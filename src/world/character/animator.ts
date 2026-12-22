// Drives the character rig every frame. Each layer (standing, walking, airborne, scene poses) is a
// pure pose; their weights are what gets smoothed, never the joints, so nothing lags or shrinks.
// The legs are solved last, from where the feet must be: a foot that is down stays exactly where
// it landed until it steps again. See gait.ts for the steps themselves.

import { Euler, MathUtils, Quaternion, Vector3, type Mesh, type Object3D } from 'three'
import { emit } from '../events'
import { world } from '../state'
import {
  CHANNELS,
  GROUNDED,
  addPose,
  airPose,
  copyPose,
  emptyPose,
  idlePose,
  landingDelta,
  mixPose,
  reactionDuration,
  reactionFrame,
  specialPose,
  walkPose,
  type Pose,
  type ReactionFrame,
  type ReactionId,
} from './pose'
import type { CharacterDriver, ExpressionId } from './driver'
import { BROW_Y } from './face'
import { Growth, armsAt, legsAt, widthAt } from './growth'
import { STANCE_X, STANCE_YAW, footPose, gaitFoot, gaitFor, roll, type FootPose, type Gait } from './gait'
import { CHEST_Y, FORE_ARM, HIP, HIPS_Y, SHIN, THIGH, UPPER_ARM } from './rig'

const JOINTS = [
  'body', 'hips', 'spine', 'chest', 'torso', 'neck', 'head',
  'shoulderL', 'upperArmL', 'elbowL', 'foreArmL', 'handL', 'fingersL', 'tipsL', 'thumbL',
  'shoulderR', 'upperArmR', 'elbowR', 'foreArmR', 'handR', 'fingersR', 'tipsR', 'thumbR',
  'hipL', 'thighL', 'kneeL', 'shinL', 'ankleL', 'toeL',
  'hipR', 'thighR', 'kneeR', 'shinR', 'ankleR', 'toeR',
  'browL', 'browR', 'eyeL', 'eyeR', 'pupilL', 'pupilR',
  'mouthSmile', 'mouthO', 'mouthFlat', 'hitProxy',
] as const
type JointName = (typeof JOINTS)[number]

interface Expression {
  browRaise: number
  browTilt: number
  lid: number
  mouth: 'smile' | 'o' | 'flat'
  smile: number
}

const EXPRESSIONS: Record<ExpressionId, Expression> = {
  neutral: { browRaise: 0, browTilt: 0.05, lid: 0.08, mouth: 'smile', smile: 0.35 },
  smile: { browRaise: 0.012, browTilt: 0, lid: 0.15, mouth: 'smile', smile: 1 },
  happy: { browRaise: 0.02, browTilt: -0.05, lid: 0.55, mouth: 'smile', smile: 1.2 },
  surprised: { browRaise: 0.045, browTilt: -0.1, lid: 0, mouth: 'o', smile: 0 },
  focused: { browRaise: -0.012, browTilt: 0.22, lid: 0.25, mouth: 'flat', smile: 0 },
  annoyed: { browRaise: -0.02, browTilt: 0.42, lid: 0.3, mouth: 'flat', smile: 0 },
  strained: { browRaise: 0.03, browTilt: -0.3, lid: 0.35, mouth: 'o', smile: 0 },
  dizzy: { browRaise: 0.02, browTilt: -0.2, lid: 0.4, mouth: 'o', smile: 0 },
}

const REACTION_CYCLE: ReactionId[] = ['giggle', 'thumbsUp', 'spin', 'highfive', 'wave']

const damp = MathUtils.damp

/** The shortest way round from one angle to another. */
function turn(from: number, to: number) {
  let delta = (to - from) % (Math.PI * 2)
  if (delta > Math.PI) delta -= Math.PI * 2
  if (delta < -Math.PI) delta += Math.PI * 2
  return delta
}

const smooth01 = (v: number) => {
  const t = MathUtils.clamp(v, 0, 1)
  return t * t * (3 - 2 * t)
}

const SIDES = ['L', 'R'] as const
/** How long one step takes when he shifts his feet on the spot, in seconds. */
const SHUFFLE = 0.24
/** Reactions that use his whole body; the smaller ones may play while he walks. */
const FREE_LEGS: ReadonlySet<ReactionId> = new Set(['hop', 'spin', 'highfive'])

/** A foot on the ground remembers the spot in the world, so it stays there while he moves over it. */
interface Foot {
  x: number
  z: number
  yaw: number
  pitch: number
  lift: number
  /** Progress of a step on the spot, or -1 when planted. */
  step: number
  /** While he grows in mid-stride: how far the planted foot is from where the gait has it. */
  ox: number
  oz: number
  from: { x: number; z: number; yaw: number }
  down: boolean
}
const newFoot = (): Foot => ({ x: 0, z: 0, yaw: 0, pitch: 0, lift: 0, step: -1, ox: 0, oz: 0, from: { x: 0, z: 0, yaw: 0 }, down: true })

export class CharacterAnimator {
  private j = {} as Record<JointName, Object3D>
  private target = emptyPose()
  private scratch = emptyPose()
  private special = emptyPose()
  private specialId: CharacterDriver['special'] = null
  private weights = { walk: 0, air: 0, special: 0, ground: 1 }
  /** Position in the step cycle, 0..1; his left foot lands at 0. */
  private phase = 0
  private gait: Gait = { stride: 1, stance: 0.6, effort: 0, run: 0 }
  private feet: [Foot, Foot] = [newFoot(), newFoot()]
  private goal: [FootPose, FootPose] = [footPose(), footPose()]
  private startBlend = 1
  private walking = false
  private settled = false
  private pace = 0
  private lean = 0
  private leanVelocity = 0
  private twist = 0
  private lastPosition = new Vector3(Number.NaN, 0, 0)
  private yaw = 0
  private yawVelocity = 0
  private look = { yaw: 0, pitch: 0, headYaw: 0, headPitch: 0 }
  private glance = { x: 0, y: 0, next: 1 }
  private hips = { x: 0, y: 0 }
  private q = { hips: new Quaternion(), foot: new Quaternion(), hip: new Quaternion(), knee: new Quaternion(), a: new Quaternion() }
  private e = new Euler()
  private reaction: { id: ReactionId; start: number } | null = null
  private frame: ReactionFrame = { pose: {}, lift: 0, yaw: 0, squash: 1, tap: 0 }
  private cycleIndex = 0
  private clickTimes: number[] = []
  private lookTarget = new Vector3(0, 1.6, 6)
  private lookOverride: { point: Vector3; until: number } | null = null
  private nextBlink = 2
  private blink = 0
  private lastActivity = 0
  private hovering = false
  private lastWave = -10
  private expr: Expression = { ...EXPRESSIONS.neutral }
  private exprHold: { id: ExpressionId; until: number } | null = null
  private stretch = { leg: 1, torso: 1, arm: 1 }
  private growth: Growth
  private age = 1
  /** His scale last frame, to notice when he is growing. */
  private size = 1
  private squash = 1
  private flatten = 0
  private time = 0
  private v = new Vector3()
  private headWorld = new Vector3()

  constructor(root: Object3D) {
    for (const name of JOINTS) {
      const node = root.getObjectByName(name)
      if (!node) throw new Error(`Character joint missing: ${name}`)
      this.j[name] = node
    }
    this.growth = new Growth(root)
    root.traverse((o) => {
      if (o.name === 'dangle') this.dangles.push(o)
    })
  }

  get hitProxy() {
    return this.j.hitProxy as Mesh
  }

  /** Pointer moved: remember it for the look-at and idle timer. */
  pointerActivity() {
    this.lastActivity = this.time
  }

  setHover(hover: boolean, interactive: boolean) {
    if (hover && !this.hovering && interactive && this.time - this.lastWave > 3.5 && !this.reaction) {
      this.trigger('wave')
      this.lastWave = this.time
      this.holdExpression('smile', 1.6)
    }
    this.hovering = hover
  }

  lookAt(point: Vector3, seconds: number) {
    this.lookOverride = { point: point.clone(), until: this.time + seconds }
  }

  trigger(id: ReactionId) {
    this.reaction = { id, start: this.time }
  }

  holdExpression(id: ExpressionId, seconds: number) {
    this.exprHold = { id, until: this.time + seconds }
  }

  /** A click landed on the character. Rapid clicking makes him annoyed. */
  clickedOn() {
    const now = this.time
    this.clickTimes = this.clickTimes.filter((t) => now - t < 1.6)
    this.clickTimes.push(now)
    this.lastActivity = now
    if (this.clickTimes.length >= 5) {
      this.clickTimes = []
      this.trigger('annoyed')
      emit({ type: 'reaction', id: 'annoyed' })
      this.holdExpression('annoyed', 2.2)
      return
    }
    const id = REACTION_CYCLE[this.cycleIndex++ % REACTION_CYCLE.length]
    this.trigger(id)
    emit({ type: 'reaction', id })
    this.holdExpression(id === 'giggle' ? 'happy' : id === 'spin' ? 'surprised' : 'smile', reactionDuration[id])
  }

  /** A click landed elsewhere: look there and hop. */
  clickedAway(point: Vector3, grounded: boolean) {
    this.lookAt(point, 1.4)
    this.lastActivity = this.time
    if (grounded && (!this.reaction || this.reaction.id === 'hop' || this.reaction.id === 'footTap' || this.reaction.id === 'lookAround')) {
      this.trigger('hop')
      this.holdExpression('surprised', 0.45)
    }
  }

  setPointerTarget(point: Vector3) {
    this.lookTarget.copy(point)
  }

  update(dt: number, root: Object3D, d: CharacterDriver) {
    this.time += dt
    const t = this.time
    const p = this.target
    const w = this.weights
    const airborne = d.arc >= 0
    this.age = d.age
    this.growth.apply(d.age)

    // ---- how he is really moving ----
    const moved = Number.isNaN(this.lastPosition.x) ? 0 : d.position.x - this.lastPosition.x
    const jumped = Number.isNaN(this.lastPosition.x) || this.lastPosition.distanceToSquared(d.position) > 1
    this.lastPosition.copy(d.position)
    if (jumped) this.arrive(airborne)
    const travel = jumped ? 0 : moved
    const speed = dt > 0 ? Math.abs(travel) / dt / d.scale : 0
    // Scenes may ask for a walk in place of travel (a platform moving with him).
    const asked = Math.abs(d.speed) > 0.05
    const wants = asked && !airborne && speed > 0.08
    const before = this.pace
    this.pace = damp(this.pace, wants ? speed : 0, wants ? 16 : 11, dt)

    // ---- turning: he swings round with some weight, and the feet follow in steps ----
    if (d.snapYaw || jumped) {
      this.yaw = d.yaw
      this.yawVelocity = 0
    } else {
      // critically damped spring: starts and stops softly; solved exactly, so any frame rate works
      const k = wants ? 13 : 9.5
      const x = turn(d.yaw, this.yaw)
      const c = this.yawVelocity + k * x
      const decay = Math.exp(-k * dt)
      this.yaw = d.yaw + (x + c * dt) * decay
      this.yawVelocity = (this.yawVelocity - k * c * dt) * decay
    }

    // ---- layers ----
    for (const c of CHANNELS) p[c] = 0
    idlePose(p, t)

    if (wants && !this.walking) {
      // Set off from standing: one foot carries him while the other is already swinging. Straight
      // out of a jump the cycle simply carries on.
      if (w.air < 0.2) this.phase = this.feet[0].z <= this.feet[1].z ? 0.62 : 0.12
      this.startBlend = 0
    }
    this.walking = wants
    gaitFor(Math.max(this.pace, 0.4), this.gait, legsAt(d.age))
    if (wants) {
      const facing = Math.sign(travel) * (Math.sign(Math.sin(this.yaw)) || 1)
      this.advance((facing * Math.abs(travel)) / (this.gait.stride * d.scale))
      this.startBlend = Math.min(1, this.startBlend + dt / 0.16)
    }
    w.walk = damp(w.walk, wants ? 1 : 0, wants ? 16 : 9, dt)
    if (w.walk > 0.002) {
      copyPose(this.scratch, p)
      walkPose(this.scratch, this.phase, this.gait.stance, this.gait.effort, this.gait.run)
      mixPose(p, this.scratch, w.walk)
    }

    w.air = damp(w.air, airborne ? 1 : 0, airborne ? 22 : 16, dt)
    if (airborne) this.airArc = d.arc
    if (w.air > 0.002) {
      copyPose(this.scratch, p)
      airPose(this.scratch, this.airArc, t)
      mixPose(p, this.scratch, w.air)
    }

    if (d.special && d.specialWeight > 0) {
      const fresh = this.specialId === null || w.special < 0.02
      copyPose(this.scratch, p)
      specialPose(this.scratch, d.special, t)
      // one scene pose melts into the next; within a pose the motion is direct
      if (fresh) copyPose(this.special, this.scratch)
      else if (this.specialId !== d.special) this.specialMix = 0
      this.specialMix = Math.min(1, this.specialMix + dt / 0.25)
      mixPose(this.special, this.scratch, this.specialMix >= 1 ? 1 : 1 - Math.exp(-14 * dt))
      this.specialId = d.special
    }
    w.special = damp(w.special, d.special ? d.specialWeight : 0, 13, dt)
    if (this.specialId && w.special > 0.002) mixPose(p, this.special, w.special)
    else if (!d.special) this.specialId = null

    // The landing sinks his hips over his feet; walking on, the give is smaller.
    if (d.landing > 0 && !this.hangs(d)) addPose(p, landingDelta(d.landing * (1 - 0.45 * w.walk)))

    // ---- weight: he leans into a start and rocks back from a stop ----
    const push = dt > 0 ? MathUtils.clamp((this.pace - before) / dt, -30, 30) * 0.0042 : 0
    const steps = Math.max(1, Math.ceil(dt / 0.012))
    for (let i = 0; i < steps; i++) {
      const h = dt / steps
      this.leanVelocity += ((push - this.lean) * 150 - this.leanVelocity * 15) * h
      this.lean += this.leanVelocity * h
    }
    p.spineRx += this.lean
    p.hipsRx += this.lean * 0.4
    p.headRx -= this.lean * 0.9
    p.shLx -= this.lean * 0.8
    p.shRx -= this.lean * 0.8

    // ---- idle fidgets ----
    if (d.interactive && !d.busy && !this.reaction && t - this.lastActivity > 7 && !airborne) {
      // Looking around turns his head away from his body, so it belongs to the title screen only.
      const pool: ReactionId[] = d.look > 0 ? ['lookAround', 'glasses', 'footTap', 'stretch'] : d.age < 1 ? ['footTap', 'stretch'] : ['glasses', 'footTap', 'stretch']
      this.trigger(pool[this.fidget++ % pool.length])
      this.lastActivity = t
    }

    // ---- reactions ----
    let lift = 0
    let extraYaw = 0
    let reactSquash = 1
    let tap = 0
    if (this.reaction) {
      const { id } = this.reaction
      const rt = t - this.reaction.start
      const dur = reactionDuration[id]
      if (rt >= dur || (!d.interactive && id !== 'hop')) {
        this.reaction = null
      } else {
        reactionFrame(id, rt, this.frame)
        // ease in and out, so an arm never snaps up
        const env = smooth01(rt / 0.2) * smooth01((dur - rt) / 0.28)
        const free = FREE_LEGS.has(id) ? env : env * (1 - w.walk)
        if (this.frame.over) for (const c of this.frame.over) p[c] *= 1 - env
        addPose(p, this.frame.pose, env)
        // A boy's head is big for his arms: his raised palm goes beside it, not in front of his glasses.
        if (id === 'highfive') p.shRz -= 0.5 * (1 - d.age) * env
        lift = this.frame.lift
        extraYaw = this.frame.yaw
        reactSquash = this.frame.squash
        tap = this.frame.tap * free
      }
    }

    // ---- where he looks ----
    this.gaze(p, d, extraYaw, dt)

    // ---- legs and hips face the way he walks; his chest opens toward the viewer ----
    const heading = wants ? Math.sign(d.speed) * (Math.PI / 2) : this.yaw
    const away = wants ? MathUtils.clamp(turn(this.yaw, heading), -0.6, 0.6) * (Math.cos(turn(this.yaw, heading)) > 0.4 ? 1 : 0) : 0
    this.twist = damp(this.twist, away, 10, dt)
    p.hipsRy += this.twist
    p.spineRy -= this.twist * 0.4
    p.chestRy -= this.twist * 0.42
    p.neckRy -= this.twist * 0.1

    // ---- root transform ----
    root.position.copy(d.position)
    root.position.y += lift * d.scale
    root.scale.setScalar(d.scale)
    root.rotation.y = this.yaw + extraYaw

    // ---- write the joints ----
    this.applyPose(p)
    this.stretch.leg = damp(this.stretch.leg, d.legStretch, 12, dt)
    this.stretch.torso = damp(this.stretch.torso, d.torsoStretch, 12, dt)
    this.stretch.arm = damp(this.stretch.arm, d.armStretch, 12, dt)
    this.applyStretch(Math.sin(t * 1.55))
    // Feet leave the ground's care in the air, in most scene poses, and in hops and spins.
    const grounded = !airborne && !this.hangs(d) && lift < 0.004
    w.ground = grounded ? damp(w.ground, 1, 24, dt) : damp(w.ground, 0, 26, dt)
    this.placeFeet(dt, root, d, grounded, jumped, tap)

    // ---- squash, flatten ----
    this.squash = damp(this.squash, d.squash * reactSquash, 18, dt)
    this.flatten = damp(this.flatten, d.flatten, 14, dt)
    const sy = this.squash
    const sxz = 1 / Math.sqrt(sy)
    this.j.body.scale.set(sxz * (1 + this.flatten * 0.25), sy, sxz * (1 - this.flatten * 0.9))

    this.swing(dt, d)
    this.updateFace(dt, d)
  }

  /** The badge, tie or drawstrings hang from his chest and lag behind its movement. */
  private swing(dt: number, d: CharacterDriver) {
    const chest = this.j.hips.rotation.x + this.j.spine.rotation.x + this.j.chest.rotation.x
    const bounce = this.weights.walk * Math.cos(this.phase * Math.PI * 4) * 0.07
    const goalX = Math.max(-chest, -0.02) + Math.max(0, this.lean) * 1.5 + bounce
    const goalZ = -(this.j.hips.rotation.z + this.j.chest.rotation.z) + this.weights.walk * Math.sin(this.phase * Math.PI * 2) * 0.09
    const s = this.dangle
    const n = Math.max(1, Math.ceil(dt / 0.012))
    const h = dt / n
    for (let i = 0; i < n; i++) {
      s.vx += ((goalX - s.x) * 90 - s.vx * 7) * h
      s.vz += ((goalZ - s.z) * 90 - s.vz * 7) * h
      s.x += s.vx * h
      s.z += s.vz * h
    }
    // it can swing out, never through his chest
    for (const g of this.dangles) g.rotation.set(-Math.max(0, s.x) * (d.flatten > 0.5 ? 0 : 1), 0, s.z)
  }

  private dangles: Object3D[] = []
  private dangle = { x: 0, z: 0, vx: 0, vz: 0 }
  private airArc = 0
  private specialMix = 1
  private fidget = 0

  /** He has just appeared somewhere else (a section link): nothing of his last step comes along. */
  private arrive(airborne: boolean) {
    const w = this.weights
    w.walk = 0
    w.air = airborne ? 1 : 0
    this.walking = false
    this.pace = 0
    this.lean = 0
    this.leanVelocity = 0
    this.twist = 0
  }

  /** In a scene pose that is not standing on anything. */
  private hangs(d: CharacterDriver) {
    return !!d.special && !GROUNDED.has(d.special) && d.specialWeight > 0.4
  }

  /** Move the step cycle on, announcing each foot as it lands. */
  private advance(cycles: number) {
    const from = this.phase
    const to = from + cycles
    if (cycles > 0 && cycles < 0.4) {
      if (Math.floor(to) > Math.floor(from)) emit({ type: 'step', foot: 'left', zone: world.zoneId })
      if (Math.floor(to + 0.5) > Math.floor(from + 0.5)) emit({ type: 'step', foot: 'right', zone: world.zoneId })
    } else if (cycles < 0 && cycles > -0.4) {
      if (Math.floor(to) < Math.floor(from)) emit({ type: 'step', foot: 'left', zone: world.zoneId })
      if (Math.floor(to + 0.5) < Math.floor(from + 0.5)) emit({ type: 'step', foot: 'right', zone: world.zoneId })
    }
    this.phase = to - Math.floor(to)
  }

  /**
   * Decide where both feet are, then bend the legs to reach them. Walking, they follow the gait.
   * Standing, they stay where they were left, and he takes a small step whenever his body has
   * turned or moved too far from them.
   */
  private placeFeet(dt: number, root: Object3D, d: CharacterDriver, grounded: boolean, jumped: boolean, tap: number) {
    const facing = root.rotation.y
    const cos = Math.cos(facing)
    const sin = Math.sin(facing)
    const s = d.scale
    const toWorld = (x: number, z: number) => [d.position.x + (x * cos + z * sin) * s, d.position.z + (-x * sin + z * cos) * s]
    // Off the ground there is nothing to stand on: keep the feet under him for when he lands.
    // Somewhere new, the spots they stood on are far away: start again from under him.
    const reset = !grounded || jumped
    const along = this.twist
    const ca = Math.cos(along)
    const sa = Math.sin(along)
    const stepping = this.feet.some((f) => f.step >= 0)
    let worst = 0
    const growing = !jumped && s !== this.size
    this.size = s

    for (let i = 0; i < 2; i++) {
      const side = i === 0 ? 1 : -1
      const f = this.feet[i]
      const goal = this.goal[i]
      if (this.walking && grounded) {
        const phase = (this.phase + (i === 0 ? 0 : 0.5)) % 1
        gaitFoot(phase, side, this.gait, goal)
        // the gait runs along his path, which is a little off the way his chest faces
        const gx = goal.x * ca + goal.z * sa
        const gz = -goal.x * sa + goal.z * ca
        const [wx, wz] = toWorld(gx, gz)
        const b = smooth01(this.startBlend)
        // His stride changes as he grows, but a foot that is down stays down where it is.
        const down = phase < this.gait.stance
        if (b < 1 || reset) f.ox = f.oz = 0
        else if (!down) {
          f.ox = damp(f.ox, 0, 18, dt)
          f.oz = damp(f.oz, 0, 18, dt)
        } else if (growing && f.down) {
          f.ox = f.x - wx
          f.oz = f.z - wz
        }
        f.down = down
        if (b < 1 && !reset) {
          f.x += (wx - f.x) * b
          f.z += (wz - f.z) * b
          f.yaw += turn(f.yaw, facing + along + goal.yaw) * b
        } else {
          f.x = wx + f.ox
          f.z = wz + f.oz
          f.yaw = facing + along + goal.yaw
        }
        f.pitch = goal.pitch * b
        f.lift = 0
        f.step = -1
        goal.y = this.goal[i].y
        this.settled = false
        continue
      }
      const [hx, hz] = toWorld(side * STANCE_X, side > 0 ? 0.012 : -0.012)
      const yaw = facing + side * STANCE_YAW
      if (reset) {
        f.x = hx
        f.z = hz
        f.yaw = yaw
        f.pitch = 0
        f.lift = 0
        f.step = -1
        continue
      }
      if (f.step >= 0) {
        f.step = Math.min(1, f.step + dt / SHUFFLE)
        const k = smooth01(f.step)
        const far = Math.hypot(hx - f.from.x, hz - f.from.z) / s
        f.x = f.from.x + (hx - f.from.x) * k
        f.z = f.from.z + (hz - f.from.z) * k
        f.yaw = f.from.yaw + turn(f.from.yaw, yaw) * k
        f.lift = Math.sin(Math.PI * f.step) * Math.min(0.055, 0.02 + far * 0.12)
        f.pitch = Math.sin(Math.PI * f.step) * 0.28 * (1 - f.step)
        if (f.step >= 1) {
          f.step = -1
          f.lift = 0
          f.pitch = 0
        }
      } else {
        // a heel left hanging by the last step comes down
        f.pitch = damp(f.pitch, 0, 16, dt)
        f.lift = 0
      }
      worst = Math.max(worst, this.strain(f, hx, hz, yaw, s))
    }

    // Take the next small step with whichever foot is further out of place.
    if (!this.walking && !reset && !stepping) {
      const limit = this.settled ? 1 : 0.3
      if (worst > limit) {
        const strain = this.feet.map((f, i) => {
          const side = i === 0 ? 1 : -1
          const [hx, hz] = toWorld(side * STANCE_X, side > 0 ? 0.012 : -0.012)
          return this.strain(f, hx, hz, facing + side * STANCE_YAW, s)
        })
        const f = this.feet[strain[0] >= strain[1] ? 0 : 1]
        f.step = 0
        f.from = { x: f.x, z: f.z, yaw: f.yaw }
        this.settled = false
      } else this.settled = true
    }

    // ---- solve the legs ----
    const g = this.weights.ground
    if (g < 0.002) return
    const stretch = this.legStretch()
    this.q.hips.copy(this.j.hips.quaternion)
    for (let i = 0; i < 2; i++) {
      const side = i === 0 ? 1 : -1
      const f = this.feet[i]
      const goal = this.goal[i]
      if (!(this.walking && grounded)) {
        roll(f.pitch - (side < 0 ? tap * 0.42 : 0), goal)
        // back to an offset from a flat sole
        goal.lift = f.lift
      } else {
        const pitch = goal.pitch * smooth01(this.startBlend)
        const lift = goal.lift
        roll(pitch, goal)
        goal.lift = lift
      }
      // planted spot -> his own space, with the foot rolled over its heel or toes
      const dx = (f.x - d.position.x) / s
      const dz = (f.z - d.position.z) / s
      const yaw = f.yaw - facing
      this.v.set(dx * cos - dz * sin + Math.sin(yaw) * goal.z, goal.y + goal.lift, dx * sin + dz * cos + Math.cos(yaw) * goal.z)
      this.solveLeg(side, this.v, yaw, goal.pitch, stretch, g)
      const toe = this.j[`toe${SIDES[i]}`]
      toe.rotation.x = goal.toe * g
    }
  }

  /** How badly a standing foot is out of place: 1 = time to move it. */
  private strain(f: Foot, x: number, z: number, yaw: number, scale: number) {
    return Math.hypot(x - f.x, z - f.z) / scale / 0.13 + Math.abs(turn(f.yaw, yaw)) / 0.6
  }

  /** Two-bone reach: bend one leg so its ankle meets `ankle`, sole turned as asked. */
  private solveLeg(side: 1 | -1, ankle: Vector3, yaw: number, pitch: number, stretch: number, weight: number) {
    const n = side === 1 ? 'L' : 'R'
    const { hips, foot, hip, knee, a } = this.q
    const l1 = THIGH * stretch
    const l2 = SHIN * stretch
    const v = ankle.sub(this.j.hips.position).applyQuaternion(a.copy(hips).invert())
    v.x -= side * HIP.x
    v.y -= HIP.y
    const reach = (l1 + l2) * 0.998
    const dist = MathUtils.clamp(v.length(), 0.2, reach)
    v.setLength(dist)
    const cosK = MathUtils.clamp((dist * dist - l1 * l1 - l2 * l2) / (2 * l1 * l2), -1, 1)
    const k = Math.acos(cosK)
    // the ankle in the leg's own plane, before the hip turns
    const py = -(l1 + l2 * cosK)
    const pz = -l2 * Math.sin(k)
    const roll = Math.asin(MathUtils.clamp(-v.x / py, -0.95, 0.95))
    const swing = Math.atan2(v.z, v.y) - Math.atan2(pz, py * Math.cos(roll))
    hip.setFromEuler(this.e.set(swing, 0, roll))
    knee.setFromEuler(this.e.set(k, 0, 0))
    // sole: turned out by `yaw`, tipped by `pitch`, whatever the leg above it does
    foot.setFromEuler(this.e.set(pitch, yaw, 0, 'YXZ'))
    this.e.order = 'XYZ'
    foot.premultiply(a.copy(hips).multiply(hip).multiply(knee).invert())
    this.j[`hip${n}`].quaternion.slerp(hip, weight)
    this.j[`knee${n}`].quaternion.slerp(knee, weight)
    this.j[`ankle${n}`].quaternion.slerp(foot, weight)
  }

  /**
   * Eyes first, then the head, then a little of the chest. On the title screen he follows the
   * pointer with all three; in the world only his eyes do, so his head stays with his body.
   */
  private gaze(p: Pose, d: CharacterDriver, extraYaw: number, dt: number) {
    const target = this.lookOverride && this.lookOverride.until > this.time ? this.lookOverride.point : this.lookTarget
    this.j.head.getWorldPosition(this.headWorld)
    this.v.copy(target).sub(this.headWorld)
    const facing = this.yaw + extraYaw
    const cos = Math.cos(facing)
    const sin = Math.sin(facing)
    const lx = this.v.x * cos - this.v.z * sin
    const lz = this.v.x * sin + this.v.z * cos
    const yawTo = MathUtils.clamp(Math.atan2(lx, Math.max(lz, 0.25)), -1.25, 1.25)
    const pitchTo = MathUtils.clamp(Math.atan2(-this.v.y, Math.hypot(lx, lz)), -0.55, 0.6)
    const g = this.look
    g.yaw = damp(g.yaw, yawTo * d.look, 9, dt)
    g.pitch = damp(g.pitch, pitchTo * d.look, 9, dt)
    p.headRy += g.yaw * 0.48
    p.neckRy += g.yaw * 0.2
    p.chestRy += g.yaw * 0.12
    p.headRx += g.pitch * 0.52
    p.neckRx += g.pitch * 0.2

    // Eyes are never quite still: every second or so they flick to a new spot nearby.
    if (this.time > this.glance.next) {
      const wide = d.look > 0 ? 0.0022 : 0.004
      this.glance.x = (Math.random() - 0.5) * 2 * wide
      this.glance.y = (Math.random() - 0.5) * wide
      this.glance.next = this.time + 0.5 + Math.random() * 1.8
    }
    const eyes = d.interactive && Math.abs(yawTo) < 1.2 ? 1 : 0
    // what the head has not covered yet, the eyes do
    const ex = MathUtils.clamp((yawTo - g.yaw * 0.8) * 0.026 * eyes, -0.015, 0.015) + this.glance.x
    const ey = MathUtils.clamp(-(pitchTo - g.pitch * 0.72) * 0.024 * eyes, -0.008, 0.008) + this.glance.y
    const { pupilL, pupilR } = this.j
    pupilL.position.x = damp(pupilL.position.x, ex, 26, dt)
    pupilL.position.y = damp(pupilL.position.y, ey, 26, dt)
    pupilR.position.x = pupilL.position.x
    pupilR.position.y = pupilL.position.y

    // Turning round, he looks where he is going before his body gets there.
    const lead = MathUtils.clamp(turn(this.yaw, d.yaw), -1, 1) * (d.snapYaw ? 0 : 0.26)
    g.headYaw = damp(g.headYaw, lead, 14, dt)
    p.headRy += g.headYaw
    p.chestRy += g.headYaw * 0.4
  }

  private applyPose(c: Pose) {
    const j = this.j
    j.hips.rotation.set(c.hipsRx, c.hipsRy, c.hipsRz)
    j.spine.rotation.set(c.spineRx, c.spineRy, c.spineRz)
    j.chest.rotation.set(c.chestRx, c.chestRy, c.chestRz)
    j.neck.rotation.set(c.neckRx, c.neckRy, 0)
    j.head.rotation.set(c.headRx, c.headRy, c.headRz)
    j.shoulderL.rotation.set(c.shLx, c.shLy, c.shLz)
    j.elbowL.rotation.set(c.elLx, c.elLy, 0)
    j.handL.rotation.set(c.hdLx, 0, c.hdLz)
    j.shoulderR.rotation.set(c.shRx, c.shRy, c.shRz)
    j.elbowR.rotation.set(c.elRx, c.elRy, 0)
    j.handR.rotation.set(c.hdRx, 0, c.hdRz)
    j.fingersL.rotation.z = -c.fgL * 1.45
    j.tipsL.rotation.z = -c.fgL * 1.75
    j.thumbL.rotation.set(c.thL * 0.35, 0, -c.thL * 0.75)
    j.fingersR.rotation.z = c.fgR * 1.45
    j.tipsR.rotation.z = c.fgR * 1.75
    j.thumbR.rotation.set(c.thR * 0.35, 0, c.thR * 0.75)
    j.hipL.rotation.set(c.hipLx, 0, c.hipLz)
    j.kneeL.rotation.set(c.knLx, 0, 0)
    j.ankleL.rotation.set(c.anLx, 0, 0)
    j.hipR.rotation.set(c.hipRx, 0, c.hipRz)
    j.kneeR.rotation.set(c.knRx, 0, 0)
    j.ankleR.rotation.set(c.anRx, 0, 0)
    j.toeL.rotation.x = 0
    j.toeR.rotation.x = 0
    this.hips.x = c.hipsX
    this.hips.y = c.hipsY
  }

  /**
   * The opening stretch was written for shorter legs. Lengthening his longer ones by the same
   * distance keeps the top of his head where that scene expects it.
   */
  private legStretch() {
    return legsAt(this.age) + ((this.stretch.leg - 1) * 0.54) / (THIGH + SHIN)
  }

  private applyStretch(breath: number) {
    const j = this.j
    const { torso } = this.stretch
    const arm = this.stretch.arm * armsAt(this.age)
    const leg = this.legStretch()
    const lx = 1 / Math.sqrt(leg)
    const ax = 1 / Math.sqrt(arm)
    for (const side of SIDES) {
      j[`thigh${side}`].scale.set(lx, leg, lx)
      j[`knee${side}`].position.y = -THIGH * leg
      j[`shin${side}`].scale.set(lx, leg, lx)
      j[`ankle${side}`].position.y = -SHIN * leg
      j[`upperArm${side}`].scale.set(ax, arm, ax)
      j[`elbow${side}`].position.y = -UPPER_ARM * arm
      j[`foreArm${side}`].scale.set(ax, arm, ax)
      j[`hand${side}`].position.y = -FORE_ARM * arm
    }
    j.hips.position.set(this.hips.x, HIPS_Y + (THIGH + SHIN) * (leg - 1) + this.hips.y, 0)
    const tx = 1 / Math.sqrt(torso)
    j.chest.position.y = CHEST_Y + 0.18 * (torso - 1)
    // his ribs fill as he breathes in
    j.torso.scale.set(tx * widthAt(this.age) * (1 + breath * 0.006), torso, tx * (1 + breath * 0.014))
    j.torso.position.y = -(torso - 1) * 0.16
  }

  private updateFace(dt: number, d: CharacterDriver) {
    const t = this.time
    let id: ExpressionId = d.expression ?? (d.age < 0.5 ? 'smile' : 'neutral')
    if (this.exprHold && this.exprHold.until > t) id = this.exprHold.id
    const target = EXPRESSIONS[id]
    const e = this.expr
    e.browRaise = damp(e.browRaise, target.browRaise + 0.01 * (1 - d.age), 14, dt)
    e.browTilt = damp(e.browTilt, target.browTilt - 0.12 * (1 - d.age), 14, dt)
    e.lid = damp(e.lid, target.lid, 16, dt)
    e.smile = damp(e.smile, target.smile, 12, dt)
    e.mouth = target.mouth

    // Blink every few seconds.
    if (t > this.nextBlink) {
      this.blink = 1
      // now and then two in a row
      this.nextBlink = t + (Math.random() < 0.18 ? 0.26 : 2 + Math.random() * 3.4)
    }
    this.blink = Math.max(0, this.blink - dt * 7)
    const blinkAmt = Math.sin(this.blink * Math.PI)
    const lid = Math.min(1, e.lid + blinkAmt)
    const eyeY = 1 - lid * 0.9
    this.j.eyeL.scale.y = eyeY
    this.j.eyeR.scale.y = eyeY

    const j = this.j
    j.browL.position.y = BROW_Y + e.browRaise
    j.browR.position.y = BROW_Y + e.browRaise
    j.browL.rotation.z = e.browTilt
    j.browR.rotation.z = -e.browTilt

    j.mouthSmile.visible = e.mouth === 'smile'
    j.mouthO.visible = e.mouth === 'o'
    j.mouthFlat.visible = e.mouth === 'flat'
    j.mouthSmile.scale.set(0.8 + e.smile * 0.25, 0.4 + e.smile * 0.7, 1)
  }

  /** World position of the middle of his face, for speech bubbles and effects. */
  headPosition(out: Vector3) {
    return this.j.head.localToWorld(out.set(0, 0.31, 0))
  }
}
