// Hero -> About. His whole body stretches like taffy toward the bottom of the page while
// the top of his head stays planted: head, torso, arms and legs all lengthen and thin out.
// Past the threshold he snaps back, shrinks and falls into the game, landing with a squash.

import { STRETCH_END } from '../conductor/timeline'
import { CHARACTER_HEIGHT, GAME_SCALE, HERO_SCALE, fx, lerpFraming } from '../framing'
import { clamp01, easeInQuad, lerp, range, smoothstep, type Choreography } from './types'

/** Whole-body stretch (volume preserving: taller and thinner), plus extra reach in the limbs. */
const MAX_BODY = 2.25
const MAX_LEG = 1.5
const MAX_TORSO = 1.15
const MAX_ARM = 1.45

/** How far the feet travel down for a given stretch, so the top of the head can stay put. */
function extension(body: number, leg: number, torso: number) {
  const localHeight = CHARACTER_HEIGHT + 0.54 * (leg - 1) + 0.18 * (torso - 1)
  return (localHeight * body - CHARACTER_HEIGHT) * HERO_SCALE
}

export const stretchFall: Choreography = (t, ctx) => {
  const d = ctx.driver

  if (t <= STRETCH_END) {
    const a = smoothstep(t / STRETCH_END)
    // Stretch builds from the feet up: legs lead, the head follows a moment later.
    const legA = smoothstep(Math.min(1, a * 1.25))
    d.squash = 1 + a * (MAX_BODY - 1)
    d.legStretch = 1 + legA * (MAX_LEG - 1)
    d.torsoStretch = 1 + a * (MAX_TORSO - 1)
    d.armStretch = 1 + a * (MAX_ARM - 1)
    d.position.copy(ctx.start)
    d.position.y -= extension(d.squash, d.legStretch, d.torsoStretch)
    d.position.x += Math.sin(ctx.time * 1.8) * 0.03 * a
    d.scale = HERO_SCALE
    d.special = 'hang'
    d.specialWeight = Math.min(1, a * 2.2)
    d.expression = a > 0.12 ? 'strained' : null
    d.look = 1 - a * 0.85
    d.interactive = a < 0.05
    d.yaw = 0.18 * (1 - a)
    lerpFraming(ctx.framing, ctx.fromFraming, ctx.fromFraming, 0)
    return
  }

  const q = (t - STRETCH_END) / (1 - STRETCH_END)
  const bottomY = ctx.start.y - extension(MAX_BODY, MAX_LEG, MAX_TORSO)
  d.interactive = false
  d.look = 0

  // 1. Snap: feet stay put, the body springs back down onto them.
  const snap = range(q, 0, 0.16)
  const springBack = 1 - Math.pow(1 - snap, 3)
  d.legStretch = lerp(MAX_LEG, 1, springBack)
  d.torsoStretch = lerp(MAX_TORSO, 1, springBack)
  d.armStretch = lerp(MAX_ARM, 1, springBack)
  // The whole body snaps back down onto his feet and squashes on the rebound.
  d.squash = snap < 1 ? lerp(MAX_BODY, 1, springBack) : 1 - Math.sin(range(q, 0.16, 0.26) * Math.PI) * 0.28

  // 2. Shrink to game size while starting to drop.
  const shrink = smoothstep(range(q, 0.12, 0.4))
  d.scale = lerp(HERO_SCALE, GAME_SCALE, shrink)

  // 3. Fall with gravity, spinning once, down to the About ground.
  const fall = range(q, 0.22, 0.86)
  const y = lerp(bottomY, ctx.end.y, easeInQuad(fall))
  const x = lerp(ctx.start.x, ctx.end.x, smoothstep(fall))
  d.position.set(x, y, 0)
  d.yaw = fall > 0 && fall < 1 ? smoothstep(fall) * Math.PI * 2 + 0.3 : fall >= 1 ? 0.6 : 0.18
  d.snapYaw = fall > 0 && fall < 1
  fx.speed = fall > 0 && fall < 1 ? Math.sin(fall * Math.PI) * 1.2 : 0
  fx.dirX = 0
  fx.dirY = -1

  // 4. Land and recover.
  const land = range(q, 0.86, 1)
  if (fall < 1) {
    d.special = snap < 1 ? 'hang' : 'fall'
    d.specialWeight = 1
    d.expression = snap < 1 ? 'strained' : 'surprised'
  } else {
    d.landing = Math.sin(clamp01(land * 1.2) * Math.PI) * 1
    d.squash = 1 - Math.sin(clamp01(land * 1.4) * Math.PI) * 0.22
    d.special = 'fall'
    d.specialWeight = 1 - smoothstep(land * 2)
    d.expression = land > 0.4 ? 'smile' : 'surprised'
  }

  // Camera: hold the hero frame through the snap, then follow him down into the game frame.
  const m = smoothstep(range(q, 0.1, 0.7))
  lerpFraming(ctx.framing, ctx.fromFraming, ctx.toFraming, m)
  if (q > 0.16) {
    // Track the falling character vertically, easing into the game focus.
    const follow = smoothstep(range(q, 0.16, 0.5))
    ctx.framing.focus.y = lerp(ctx.framing.focus.y, y + 1, follow * (1 - land))
    ctx.framing.focus.x = lerp(ctx.framing.focus.x, x, follow)
  }
}
