// The director turns the story position into a character performance and a
// camera framing, every frame, as a pure function of the timeline plus a little memory
// (walk distance and facing). Zones and props read `world` to sync their own animation.

import { Color, MathUtils, Vector3 } from 'three'
import { conductor } from './conductor/conductor'
import { panelScale, DOCKED, SIDEWAYS } from '../ui/layout'
import { announce } from './announcer'
import { FINISH, resolve, samplePath, zones, type ZoneSpec } from './conductor/timeline'
import { driver } from './character/driver'
import { sizeAt } from './character/growth'
import { CHARACTER_HEIGHT, GAME_SCALE, HERO_SCALE, cameraTarget, fx, heroAnchor, makeFraming, type Framing } from './framing'
import { choreographies } from './transitions'
import { world } from './state'
import type { TransitionContext } from './transitions/types'
import { smoothstep } from './transitions/types'

export { world }

const fromFraming = makeFraming()
const toFraming = makeFraming()
const start = new Vector3()
const end = new Vector3()
const colorA = new Color()
const colorB = new Color()
let prevX = Number.NaN
let stillFor = 0

const ctx: TransitionContext = {
  spec: null as never,
  from: zones.hero,
  to: zones.about,
  start,
  end,
  fromFraming,
  toFraming,
  driver,
  framing: cameraTarget,
  time: 0,
}

const docked = window.matchMedia(DOCKED)
const sideways = window.matchMedia(SIDEWAYS)
/** The panel is along the bottom and he is framed above it. */
function isPortrait() {
  return docked.matches && !sideways.matches
}

/** Room a card takes on the left, gutter included (CSS px). */
const CARD_ROOM = 490
/** Room he needs behind him, in world units: half his width with his arms out. In Pasargad the card terminal floats after him. */
const HIS_ROOM = 0.45
const HIS_ROOM_WITH_TERMINAL = 1.35
/** Air between him and the card (CSS px). */
const AIR = 20
/** About has two things behind him: a narrower card, then his speech bubble up to its tail. */
const PLAYER_CARD_ROOM = 360
const bubbleRoom = (vw: number) => (vw < 1100 ? 310 : 395)
/** In a low window the bubble cannot stand above his head, so it sits this much further back. */
const LOW = 680
const BESIDE_HIS_HEAD = 80

/** Which way he faces, 1 or -1, eased so that turning round slides the view instead of throwing it. */
let heading = 1

/**
 * Where he stands across the screen. The card is on the left, behind him, and he stands just
 * clear of it, so most of the screen shows the way ahead. Walking back he moves over to the right.
 */
function acrossScreen(zone: ZoneSpec) {
  const back = (1 - heading) / 2
  if (zone.camera.ndcX !== undefined) return isPortrait() ? 0 : zone.camera.ndcX
  // The card is below him: he keeps a little to the side he comes from.
  if (isPortrait()) return -0.3 * heading
  const vw = window.innerWidth
  const vh = window.innerHeight
  // The view is centred on a point ahead of him, so he stands `lookAhead` further back than it.
  const unit = vh / zone.camera.view
  if (sideways.matches) {
    // The card takes a share of the width there (Journey.module.css), and the terminal needs its place beside it.
    const withTerminal = (2 * (vw * 0.55 + (HIS_ROOM_WITH_TERMINAL + zone.camera.lookAhead) * unit)) / vw - 1
    return (zone.id === 'pasargad' ? Math.min(Math.max(withTerminal, 0.38), 0.5) : 0.3) + 0.2 * back
  }
  const room =
    zone.id === 'about'
      ? (PLAYER_CARD_ROOM + bubbleRoom(vw)) * panelScale() + (vh < LOW ? BESIDE_HIS_HEAD : 0)
      : CARD_ROOM * panelScale() + AIR + (zone.id === 'pasargad' ? HIS_ROOM_WITH_TERMINAL : HIS_ROOM) * unit
  const clear = (2 * (room + zone.camera.lookAhead * unit)) / vw - 1
  return Math.min(Math.max(clear, -0.3) + 0.3 * back, 0.65)
}

export function heroFraming(out: Framing) {
  const zone = zones.hero
  const vw = window.innerWidth
  const vh = window.innerHeight
  out.focus.set(zone.origin[0], zone.origin[1], 0)
  // Phones and portrait tablets use the stacked name, so he takes a share of the height instead.
  const desiredPx = isPortrait() ? vh * 0.3 : Math.min(vh * 0.43, vw * 0.36)
  out.view = (CHARACTER_HEIGHT * HERO_SCALE * vh) / desiredPx
  if (heroAnchor.ready) {
    out.ndcX = (heroAnchor.x / vw) * 2 - 1
    out.ndcY = -((heroAnchor.y / vh) * 2 - 1)
  } else {
    out.ndcX = 0.35
    out.ndcY = -0.25
  }
  out.fov = zone.camera.fov
  out.tilt = 0
  return out
}

export function zoneFraming(zone: ZoneSpec, x: number, groundY: number, dir: 1 | -1, out: Framing) {
  if (zone.id === 'hero') return heroFraming(out)
  const c = zone.camera
  const portrait = isPortrait()
  out.focus.set(Math.min(x + c.lookAhead * dir, zone.origin[0] + (c.holdAt ?? Infinity)), groundY + CHARACTER_HEIGHT * GAME_SCALE * 0.5, 0)
  out.view = portrait ? c.view * (c.portrait?.zoom ?? 1.35) : c.view
  out.ndcX = acrossScreen(zone)
  // Portrait: the panel docks over the bottom half, so he stands just above it with headroom
  // for his jump arcs below the HUD.
  out.ndcY = portrait ? (c.portrait?.ndcY ?? 0.28) : c.ndcY
  out.fov = c.fov
  out.tilt = c.tilt
  return out
}

function placeOnPath(zone: ZoneSpec, p: number, out: Vector3) {
  const s = samplePath(zone, p)
  return out.set(s.x, s.y, 0)
}

function resetDriver() {
  driver.special = null
  driver.specialWeight = 0
  driver.legStretch = 1
  driver.torsoStretch = 1
  driver.armStretch = 1
  driver.squash = 1
  driver.flatten = 0
  driver.landing = 0
  driver.arc = -1
  driver.expression = null
  driver.interactive = true
  // He follows the pointer only on the title screen; in the world his head stays with his body.
  driver.look = 0
  driver.snapYaw = false
  driver.age = 1
  driver.stroll = false
  fx.speed = 0
  fx.dirX = 0
  fx.dirY = 1
  world.wing = 0
}

/** He grows up on the ruler bridge, between his school and his university. */
const ageAt = (x: number) => smoothstep(Math.min(1, Math.max(0, (x - 8.3) / 2.4)))

export function direct(dt: number) {
  world.time += dt
  ctx.time = world.time
  resetDriver()
  const { segment, local } = resolve(conductor.smooth)
  world.local = local
  const facing = segment.kind === 'zone' && !conductor.reducedMotion ? world.dir : 1
  heading = MathUtils.damp(heading, facing, 2.5, dt)
  announce(segment, local)

  if (segment.kind === 'zone') {
    const zone = segment.zone
    world.zoneId = zone.id
    world.transitionId = null
    driver.outfit = zone.outfit
    world.skyTop.set(zone.sky[0])
    world.skyBottom.set(zone.sky[1])
    world.light = zone.light ?? 1

    if (zone.id === 'hero') {
      driver.position.set(zone.origin[0], zone.origin[1], 0)
      driver.look = 1
      driver.scale = HERO_SCALE
      driver.yaw = 0.18
      driver.speed = 0
      driver.busy = false
      world.ground = Number.NaN
      heroFraming(cameraTarget)
      prevX = Number.NaN
      return
    }

    const sample = samplePath(zone, local)
    driver.position.set(sample.x, sample.y, 0)
    driver.age = zone.id === 'education' ? ageAt(sample.x - zone.origin[0]) : 1
    driver.scale = GAME_SCALE * sizeAt(driver.age)
    driver.stroll = true
    driver.arc = sample.arc
    driver.landing = sample.landing
    world.ground = sample.ground
    if (zone.airPose && (sample.arc >= 0 || sample.glide >= 0)) {
      // Airborne under a wing: thermal climbs and glides use the harness pose.
      const t = sample.arc >= 0 ? sample.arc : sample.glide
      const envelope = Math.min(1, t / 0.12, (1 - t) / 0.1)
      driver.special = zone.airPose
      driver.specialWeight = Math.max(0, envelope)
      driver.arc = -1
      if (zone.wing) world.wing = Math.max(0, Math.min(1, t / 0.08, (1 - t) / 0.06))
    }

    // A teleport moves him a long way in one frame; that is not a sprint.
    const dx = Number.isNaN(prevX) || Math.abs(sample.x - prevX) > 2 ? 0 : sample.x - prevX
    prevX = sample.x
    const speed = dt > 0 ? dx / dt : 0
    driver.speed = speed
    if (Math.abs(dx) < 1) driver.distance += Math.abs(dx)
    if (Math.abs(speed) > 0.12) {
      world.dir = speed > 0 ? 1 : -1
      stillFor = 0
    } else {
      stillFor += dt
    }
    driver.busy = Math.abs(speed) > 0.08 || conductor.traveling
    // Walking: face the travel direction in a 3/4 view. Standing: face the camera.
    const walkingYaw = world.dir * (Math.PI / 2 - 0.42)
    const restingYaw = 0
    driver.yaw = stillFor > 0.35 && sample.arc < 0 ? restingYaw : walkingYaw
    if (zone.restPose && local > FINISH && stillFor > 0.4) {
      driver.special = zone.restPose
      driver.specialWeight = Math.min(1, (stillFor - 0.4) * 3)
      driver.yaw = 0
      driver.expression = 'happy'
    }
    // Portrait leaves little headroom above him, so there the camera rides half of each jump arc.
    const frameY = sample.arc >= 0 && isPortrait() ? (sample.frame + sample.y) / 2 : sample.frame
    zoneFraming(zone, sample.x, frameY, world.dir, cameraTarget)
    return
  }

  // ---- transition ----
  const spec = segment.transition
  const from = zones[spec.from]
  const to = zones[spec.to]
  world.transitionId = spec.id
  world.zoneId = local < 0.5 ? from.id : to.id
  ctx.spec = spec
  ctx.from = from
  ctx.to = to
  if (from.id === 'hero') start.set(from.origin[0], from.origin[1], 0)
  else placeOnPath(from, 1, start)
  placeOnPath(to, 0, end)
  zoneFraming(from, start.x, start.y, 1, fromFraming)
  zoneFraming(to, end.x, end.y, 1, toFraming)
  driver.outfit = local < 0.5 ? from.outfit : to.outfit
  driver.scale = GAME_SCALE
  driver.speed = 0
  driver.busy = true
  world.dir = 1
  world.ground = Number.NaN
  const k = smoothstep(local)
  world.light = (from.light ?? 1) + ((to.light ?? 1) - (from.light ?? 1)) * k
  world.skyTop.copy(colorA.set(from.sky[0]).lerp(colorB.set(to.sky[0]), k))
  world.skyBottom.copy(colorA.set(from.sky[1]).lerp(colorB.set(to.sky[1]), k))
  choreographies[spec.id](local, ctx)
  // He arrives at school as a boy; every other scene change is the adult's.
  driver.age = to.id === 'education' && local >= 0.5 ? 0 : 1
  driver.scale *= sizeAt(driver.age)
  prevX = driver.position.x
}
