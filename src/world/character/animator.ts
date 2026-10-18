// Drives the character rig every frame: blends base clips from the driver, layers
// pointer reactions and look-at on top, damps everything, and writes the joints.

import { MathUtils, Vector3, type Camera, type Mesh, type Object3D } from 'three'
import {
  CHANNELS,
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

/** Walk cycles per second at the zones' pace: a brisk walk (two steps per cycle). */
const STROLL_CADENCE = 2.1

const JOINTS = [
  'body', 'hips', 'spine', 'chest', 'torso', 'neck', 'head',
  'shoulderL', 'upperArmL', 'elbowL', 'foreArmL', 'handL',
  'shoulderR', 'upperArmR', 'elbowR', 'foreArmR', 'handR',
  'hipL', 'thighL', 'kneeL', 'shinL', 'ankleL',
  'hipR', 'thighR', 'kneeR', 'shinR', 'ankleR',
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

function dampAngle(current: number, target: number, lambda: number, dt: number) {
  let delta = (target - current) % (Math.PI * 2)
  if (delta > Math.PI) delta -= Math.PI * 2
  if (delta < -Math.PI) delta += Math.PI * 2
  return current + delta * (1 - Math.exp(-lambda * dt))
}

export class CharacterAnimator {
  private j = {} as Record<JointName, Object3D>
  private current = emptyPose()
  private target = emptyPose()
  private scratch = emptyPose()
  private phase = 0
  private lastDistance = 0
  private yaw = 0
  private reaction: { id: ReactionId; start: number } | null = null
  private frame: ReactionFrame = { pose: {}, lift: 0, yaw: 0, squash: 1 }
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
      this.holdExpression('annoyed', 2.2)
      return
    }
    const id = REACTION_CYCLE[this.cycleIndex++ % REACTION_CYCLE.length]
    this.trigger(id)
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

  update(dt: number, root: Object3D, d: CharacterDriver, camera: Camera) {
    this.time += dt
    const t = this.time
    const p = this.target

    // ---- base: idle <-> walk ----
    const step = d.distance - this.lastDistance
    this.lastDistance = d.distance
    const stride = 0.92 * d.scale
    // In the zones he covers ground faster than his short legs could walk it. Rather than spin
    // them up into a sprint, the walk keeps a walking cadence and posture and glides a little,
    // as cartoon walks do. Transitions keep their speed-driven walk-to-run.
    let cycles = Math.abs(step) < 2 ? Math.abs(step) / stride : 0
    if (d.stroll) cycles = Math.min(cycles, STROLL_CADENCE * dt)
    this.phase += cycles * Math.PI * 2
    const speed = Math.abs(d.speed)
    const walkW = MathUtils.clamp(speed / 1.1, 0, 1)
    const intensity = d.stroll ? 0 : MathUtils.clamp((speed - 2.2) / 3, 0, 1)

    for (const c of CHANNELS) p[c] = 0
    idlePose(p, t)
    if (walkW > 0.001) {
      copyPose(this.scratch, p)
      walkPose(this.scratch, this.phase, intensity)
      mixPose(p, this.scratch, walkW)
    }
    if (d.arc >= 0) {
      copyPose(this.scratch, p)
      airPose(this.scratch, d.arc, t)
      mixPose(p, this.scratch, 1)
    }
    if (d.landing > 0) addPose(p, landingDelta(d.landing))
    if (d.special && d.specialWeight > 0) {
      copyPose(this.scratch, p)
      specialPose(this.scratch, d.special, t)
      mixPose(p, this.scratch, d.specialWeight)
    }

    // ---- idle fidgets ----
    const idleFor = t - this.lastActivity
    if (d.interactive && !d.busy && !this.reaction && idleFor > 8 && d.arc < 0) {
      // Looking around turns his head away from his body, so it belongs to the title screen only.
      this.trigger(d.look > 0 && Math.random() < 0.5 ? 'lookAround' : 'footTap')
      this.lastActivity = t
    }

    // ---- reactions ----
    let lift = 0
    let extraYaw = 0
    let reactSquash = 1
    if (this.reaction) {
      const rt = t - this.reaction.start
      const dur = reactionDuration[this.reaction.id]
      if (rt >= dur || (!d.interactive && this.reaction.id !== 'hop')) {
        this.reaction = null
      } else {
        reactionFrame(this.reaction.id, rt, this.frame)
        const env = Math.min(rt / 0.12, 1, (dur - rt) / 0.2)
        addPose(p, this.frame.pose, env)
        lift = this.frame.lift
        extraYaw = this.frame.yaw
        reactSquash = this.frame.squash
      }
    }

    // ---- look at pointer ----
    if (d.look > 0) {
      const target = this.lookOverride && this.lookOverride.until > t ? this.lookOverride.point : this.lookTarget
      this.j.head.getWorldPosition(this.headWorld)
      this.v.copy(target).sub(this.headWorld)
      // Into the character's yaw frame.
      const facing = this.yaw + extraYaw
      const cos = Math.cos(-facing)
      const sin = Math.sin(-facing)
      const lx = this.v.x * cos + this.v.z * sin
      const lz = -this.v.x * sin + this.v.z * cos
      const yawTo = MathUtils.clamp(Math.atan2(lx, Math.max(lz, 0.25)), -1.25, 1.25)
      const pitchTo = MathUtils.clamp(Math.atan2(-this.v.y, Math.hypot(lx, lz)), -0.55, 0.6)
      const w = d.look
      p.headRy += yawTo * 0.5 * w
      p.neckRy += yawTo * 0.22 * w
      p.chestRy += yawTo * 0.12 * w
      p.headRx += pitchTo * 0.55 * w
      p.neckRx += pitchTo * 0.2 * w
      const residualYaw = yawTo * 0.16
      this.j.pupilL.position.x = damp(this.j.pupilL.position.x, MathUtils.clamp(residualYaw * 0.06, -0.016, 0.016), 18, dt)
      this.j.pupilR.position.x = this.j.pupilL.position.x
      this.j.pupilL.position.y = damp(this.j.pupilL.position.y, MathUtils.clamp(-pitchTo * 0.03, -0.014, 0.014), 18, dt)
      this.j.pupilR.position.y = this.j.pupilL.position.y
    } else {
      // Not following anything: the eyes settle straight ahead with the head.
      this.j.pupilL.position.x = damp(this.j.pupilL.position.x, 0, 12, dt)
      this.j.pupilL.position.y = damp(this.j.pupilL.position.y, 0, 12, dt)
      this.j.pupilR.position.x = this.j.pupilL.position.x
      this.j.pupilR.position.y = this.j.pupilL.position.y
    }

    // ---- damp and write joints ----
    const lambda = d.special ? 10 : 15
    for (const key in p) {
      const c = key as keyof Pose
      this.current[c] = damp(this.current[c], p[c], lambda, dt)
    }
    this.applyPose(this.current)

    // ---- stretch, squash, flatten ----
    this.stretch.leg = damp(this.stretch.leg, d.legStretch, 12, dt)
    this.stretch.torso = damp(this.stretch.torso, d.torsoStretch, 12, dt)
    this.stretch.arm = damp(this.stretch.arm, d.armStretch, 12, dt)
    this.applyStretch()
    this.squash = damp(this.squash, d.squash * reactSquash, 18, dt)
    this.flatten = damp(this.flatten, d.flatten, 14, dt)
    const sy = this.squash
    const sxz = 1 / Math.sqrt(sy)
    const body = this.j.body
    body.scale.set(sxz * (1 + this.flatten * 0.25), sy, sxz * (1 - this.flatten * 0.9))

    // ---- root transform ----
    root.position.copy(d.position)
    root.position.y += lift * d.scale
    root.scale.setScalar(d.scale)
    this.yaw = d.snapYaw ? d.yaw : dampAngle(this.yaw, d.yaw, 9, dt)
    root.rotation.y = this.yaw + extraYaw

    // ---- face ----
    this.updateFace(dt, d)
    void camera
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
    j.hipL.rotation.set(c.hipLx, 0, c.hipLz)
    j.kneeL.rotation.set(c.knLx, 0, 0)
    j.ankleL.rotation.set(c.anLx, 0, 0)
    j.hipR.rotation.set(c.hipRx, 0, c.hipRz)
    j.kneeR.rotation.set(c.knRx, 0, 0)
    j.ankleR.rotation.set(c.anRx, 0, 0)
    this.hipsY = c.hipsY
  }

  private hipsY = 0

  private applyStretch() {
    const j = this.j
    const { leg, torso, arm } = this.stretch
    const lx = 1 / Math.sqrt(leg)
    for (const side of ['L', 'R'] as const) {
      j[`thigh${side}`].scale.set(lx, leg, lx)
      j[`knee${side}`].position.y = -0.28 * leg
      j[`shin${side}`].scale.set(lx, leg, lx)
      j[`ankle${side}`].position.y = -0.26 * leg
      const ax = 1 / Math.sqrt(arm)
      j[`upperArm${side}`].scale.set(ax, arm, ax)
      j[`elbow${side}`].position.y = -0.215 * arm
      j[`foreArm${side}`].scale.set(ax, arm, ax)
      j[`hand${side}`].position.y = -0.2 * arm
    }
    j.hips.position.y = 0.2 + 0.54 * leg + this.hipsY
    const tx = 1 / Math.sqrt(torso)
    j.chest.position.y = 0.18 * torso
    j.torso.scale.set(tx, torso, tx)
    j.torso.position.y = -(torso - 1) * 0.16
  }

  private updateFace(dt: number, d: CharacterDriver) {
    const t = this.time
    let id: ExpressionId = d.expression ?? 'neutral'
    if (this.exprHold && this.exprHold.until > t) id = this.exprHold.id
    const target = EXPRESSIONS[id]
    const e = this.expr
    e.browRaise = damp(e.browRaise, target.browRaise, 14, dt)
    e.browTilt = damp(e.browTilt, target.browTilt, 14, dt)
    e.lid = damp(e.lid, target.lid, 16, dt)
    e.smile = damp(e.smile, target.smile, 12, dt)
    e.mouth = target.mouth

    // Blink every few seconds.
    if (t > this.nextBlink) {
      this.blink = 1
      this.nextBlink = t + 2.2 + Math.random() * 3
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

  /** World position of the head center, for camera framing and effects. */
  headPosition(out: Vector3) {
    return this.j.head.getWorldPosition(out)
  }
}
