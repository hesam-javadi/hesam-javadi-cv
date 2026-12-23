// Procedural pose clips. A pose is a flat record of joint channels (radians, plus a
// hips offset). Clips are pure functions of time/phase so they blend cleanly.
//
// Axis conventions (character faces +z):
//   limb rotation about x: negative swings the limb forward, positive swings it back.
//   elbows bend with negative x, knees bend with positive x.
//   arm raise sideways: left arm +z, right arm -z. Head pitch: +x looks down.

export const CHANNELS = [
  'hipsX', 'hipsY', 'hipsRx', 'hipsRy', 'hipsRz',
  'spineRx', 'spineRy', 'spineRz',
  'chestRx', 'chestRy', 'chestRz',
  'neckRx', 'neckRy',
  'headRx', 'headRy', 'headRz',
  'shLx', 'shLy', 'shLz', 'elLx', 'elLy', 'hdLx', 'hdLz',
  'shRx', 'shRy', 'shRz', 'elRx', 'elRy', 'hdRx', 'hdRz',
  'hipLx', 'hipLz', 'knLx', 'anLx',
  'hipRx', 'hipRz', 'knRx', 'anRx',
  // how far the fingers curl (0 = straight, 1 = a fist), and the thumb folds in
  'fgL', 'thL', 'fgR', 'thR',
] as const

export type Channel = (typeof CHANNELS)[number]
export type Pose = Record<Channel, number>

export function emptyPose(): Pose {
  const p = {} as Pose
  for (const c of CHANNELS) p[c] = 0
  return p
}

export function copyPose(into: Pose, from: Pose) {
  for (const c of CHANNELS) into[c] = from[c]
}

/** into = into * (1 - w) + other * w */
export function mixPose(into: Pose, other: Pose, w: number) {
  if (w <= 0) return
  if (w >= 1) return copyPose(into, other)
  for (const c of CHANNELS) into[c] += (other[c] - into[c]) * w
}

export function addPose(into: Pose, delta: Partial<Pose>, w = 1) {
  for (const key in delta) {
    const c = key as Channel
    into[c] += (delta[c] ?? 0) * w
  }
}

const clamp01 = (v: number) => Math.min(Math.max(v, 0), 1)
const smooth = (t: number) => t * t * (3 - 2 * t)

// ---------- base clips ----------

/** Relaxed hands: fingers slightly curled. */
function restHands(p: Pose) {
  p.fgL = 0.3
  p.fgR = 0.3
  p.thL = 0.15
  p.thR = 0.15
}

/** Standing: he breathes, and every few seconds moves his weight from one leg to the other. */
export function idlePose(p: Pose, t: number) {
  const breath = Math.sin(t * 1.55)
  // rests on one leg, then the other, rather than swaying like a pendulum
  const shift = Math.tanh(2.6 * Math.sin(t * 0.42 + 0.9)) * 0.85 + Math.sin(t * 0.9) * 0.08
  const late = Math.tanh(2.6 * Math.sin(t * 0.42 + 0.65)) * 0.85
  p.hipsX = shift * 0.026
  p.hipsY = 0.004 + breath * 0.0015
  p.hipsRz = shift * 0.045
  p.hipsRy = shift * -0.04
  p.spineRz = -late * 0.05
  p.spineRx = 0.015
  p.chestRz = -late * 0.02
  p.chestRx = -0.02 - breath * 0.012
  p.neckRx = 0.02 + breath * 0.006
  p.headRz = late * 0.025
  p.headRy = Math.sin(t * 0.31) * 0.04
  p.shLz = 0.075 + breath * 0.008 + shift * 0.02
  p.shRz = -0.075 - breath * 0.008 + shift * 0.02
  p.shLx = 0.03 + late * 0.02
  p.shRx = 0.03 - late * 0.02
  p.shLy = 0.12
  p.shRy = -0.12
  p.elLx = -0.24 - breath * 0.012
  p.elRx = -0.24 - breath * 0.012
  p.hdLz = -0.05
  p.hdRz = 0.05
  restHands(p)
}

/**
 * Upper body and pelvis of the walk; the legs follow the feet (see gait.ts). `phase` is 0..1 with
 * his left heel landing at 0.
 */
export function walkPose(p: Pose, phase: number, stance: number, effort: number, run: number) {
  const a = phase * Math.PI * 2
  // the pelvis and arms are furthest round as the heel lands
  const swing = Math.cos(a - 0.12)
  const mid = (stance / 2) * Math.PI * 2
  // highest over the standing leg when walking; lowest there when running
  const bob = Math.cos(2 * (a - mid))
  p.hipsY = (-0.044 - 0.026 * run) * effort - 0.004 + bob * (0.027 * (1 - run) - 0.034 * run) * effort
  p.hipsX = Math.cos(a - mid) * 0.016 * (1 - run * 0.5)
  p.hipsRy = -swing * 0.17 * effort
  p.hipsRz = Math.cos(a - mid) * 0.045 * effort
  p.hipsRx = 0.02 + 0.05 * run
  p.spineRx = 0.07 * effort + 0.09 * run
  p.spineRz = -p.hipsRz * 0.7
  p.spineRy = swing * 0.12 * effort
  p.chestRy = swing * (0.17 + 0.06 * run) * effort
  p.chestRx = 0.01 - bob * 0.012 * effort
  p.chestRz = -p.hipsRz * 0.4
  // his gaze stays level and ahead whatever the body does
  p.neckRy = -(p.hipsRy + p.spineRy + p.chestRy) * 0.5
  p.headRy = p.neckRy
  p.headRx = -(p.spineRx + p.chestRx + p.hipsRx) * 0.8
  p.headRz = -(p.hipsRz + p.spineRz + p.chestRz) * 0.8
  const arm = (0.52 + 0.25 * run) * effort
  const fwdL = -swing
  const fwdR = swing
  // the left arm goes back as the left heel lands
  p.shLx = 0.06 - fwdL * arm
  p.shRx = 0.06 - fwdR * arm
  p.shLz = 0.07 + 0.04 * run
  p.shRz = -0.07 - 0.04 * run
  p.shLy = 0.1
  p.shRy = -0.1
  // the forearm trails the upper arm a little
  const lagL = Math.max(0, -Math.cos(a - 0.5))
  const lagR = Math.max(0, Math.cos(a - 0.5))
  p.elLx = -0.24 - 0.12 * effort - lagL * 0.42 * effort - 0.95 * run
  p.elRx = -0.24 - 0.12 * effort - lagR * 0.42 * effort - 0.95 * run
  p.hdLx = Math.cos(a - 0.9) * 0.12 * effort
  p.hdRx = -Math.cos(a - 0.9) * 0.12 * effort
  restHands(p)
  p.fgL += 0.12 + 0.25 * run
  p.fgR += 0.12 + 0.25 * run
}

/** In the air: takeoff push, tucked peak, legs reaching for the landing. */
export function airPose(p: Pose, arc: number, t: number) {
  const up = clamp01(arc / 0.3)
  const down = clamp01((arc - 0.62) / 0.38)
  const tuck = smooth(up) * (1 - smooth(down))
  p.hipsY = 0
  p.spineRx = -0.08 + tuck * 0.18
  p.hipLx = -0.25 - tuck * 0.65 + down * 0.15
  p.hipRx = -0.05 - tuck * 0.4 + down * 0.25
  p.knLx = 0.35 + tuck * 0.95 - down * 0.4
  p.knRx = 0.25 + tuck * 0.8 - down * 0.25
  p.anLx = 0.3
  p.anRx = 0.35
  p.shLx = -1.2 * smooth(up) + down * 0.6
  p.shRx = -0.9 * smooth(up) + down * 0.5
  p.shLz = 0.45 + down * 0.6 + Math.sin(t * 9) * 0.04
  p.shRz = -0.45 - down * 0.6 - Math.sin(t * 9) * 0.04
  p.elLx = -0.6
  p.elRx = -0.7
  p.headRx = -0.1 + down * 0.25
  p.fgL = 0.15
  p.fgR = 0.15
}

/**
 * Absorbing a landing; `amount` is 0..1. The hips sink and the feet stay where they are, so the
 * knees bend by themselves.
 */
export function landingDelta(amount: number): Partial<Pose> {
  return {
    hipsY: -0.13 * amount,
    hipsRx: 0.12 * amount,
    spineRx: 0.2 * amount,
    chestRx: 0.08 * amount,
    shLz: 0.4 * amount,
    shRz: -0.4 * amount,
    elLx: -0.25 * amount,
    elRx: -0.25 * amount,
    headRx: -0.2 * amount,
  }
}

// ---------- special poses used by transitions ----------

export type SpecialPose =
  | 'fall'
  | 'hang'
  | 'glide'
  | 'ride'
  | 'celebrate'
  | 'crouch'
  | 'wriggle'
  | 'carried'
  | 'sit'
  | 'flat'
  | 'reach'

/** Special poses that stand on the ground: the feet stay planted and the legs bend to suit. */
export const GROUNDED: ReadonlySet<SpecialPose> = new Set(['celebrate', 'crouch', 'reach', 'flat', 'wriggle'])

export function specialPose(p: Pose, id: SpecialPose, t: number) {
  switch (id) {
    case 'fall': {
      p.spineRx = -0.18
      p.headRx = -0.25
      p.shLx = -2.5 + Math.sin(t * 13) * 0.35
      p.shRx = -2.5 + Math.sin(t * 13 + 1.4) * 0.35
      p.shLz = 0.55
      p.shRz = -0.55
      p.elLx = -0.35
      p.elRx = -0.35
      p.hipLx = Math.sin(t * 11) * 0.55
      p.hipRx = -Math.sin(t * 11) * 0.55
      p.knLx = 0.55 + Math.cos(t * 11) * 0.25
      p.knRx = 0.55 - Math.cos(t * 11) * 0.25
      p.hipLz = 0.12
      p.hipRz = -0.12
      break
    }
    case 'hang': {
      const sway = Math.sin(t * 2.1)
      p.headRx = 0.42
      p.neckRx = 0.12
      p.spineRx = 0.05
      p.shLz = 0.06 + sway * 0.04
      p.shRz = -0.06 + sway * 0.04
      p.shLx = sway * 0.08
      p.shRx = -sway * 0.08
      p.elLx = -0.05
      p.elRx = -0.05
      p.hipLz = 0.0
      p.hipRz = 0.0
      p.anLx = 0.55
      p.anRx = 0.55
      p.hipsRz = sway * 0.03
      break
    }
    case 'glide': {
      // Seated in a paraglider harness, hands up on the brake toggles.
      p.hipLx = -1.35
      p.hipRx = -1.35
      p.knLx = 0.55
      p.knRx = 0.6
      p.anLx = -0.1
      p.anRx = -0.1
      p.spineRx = -0.12
      p.shLx = -2.75
      p.shRx = -2.75
      p.shLz = 0.32 + Math.sin(t * 1.7) * 0.05
      p.shRz = -0.32 + Math.sin(t * 1.7 + 0.8) * 0.05
      p.elLx = -0.55
      p.elRx = -0.55
      p.headRx = -0.12
      break
    }
    case 'ride': {
      // Surf stance on a moving platform.
      p.hipsRy = 0.55
      p.hipsY = -0.06
      p.hipLx = -0.35
      p.hipRx = 0.3
      p.knLx = 0.45
      p.knRx = 0.4
      p.spineRx = 0.12
      p.chestRy = -0.45
      p.headRy = -0.15
      p.shLz = 1.05 + Math.sin(t * 3) * 0.08
      p.shRz = -1.05 + Math.sin(t * 3) * 0.08
      p.elLx = -0.2
      p.elRx = -0.2
      break
    }
    case 'celebrate': {
      const b = Math.abs(Math.sin(t * 5))
      p.hipsY = -0.045 + b * 0.05
      p.fgL = 0.95
      p.fgR = 0.95
      p.thL = 0.8
      p.thR = 0.8
      p.shLz = 2.55 + Math.sin(t * 10) * 0.12
      p.shRz = -2.55 - Math.sin(t * 10) * 0.12
      p.elLx = -0.2
      p.elRx = -0.2
      p.headRx = -0.2
      p.knLx = 0.15 + (1 - b) * 0.2
      p.knRx = 0.15 + (1 - b) * 0.2
      break
    }
    case 'crouch': {
      p.hipsY = -0.27
      p.hipLx = -0.95
      p.hipRx = -0.95
      p.knLx = 1.6
      p.knRx = 1.6
      p.anLx = -0.6
      p.anRx = -0.6
      p.spineRx = 0.45
      p.shLx = -0.6
      p.shRx = -0.6
      p.elLx = -0.9
      p.elRx = -0.9
      p.headRx = -0.35
      break
    }
    case 'wriggle': {
      const w = Math.sin(t * 16)
      p.hipsRz = w * 0.12
      p.spineRz = -w * 0.18
      p.chestRz = w * 0.1
      p.shLz = 1.5 + w * 0.5
      p.shRz = -1.5 + w * 0.5
      p.elLx = -1.2
      p.elRx = -1.2
      p.knLx = 0.3
      p.knRx = 0.3
      break
    }
    case 'carried': {
      // Hanging from a hook by the collar: limp limbs, gentle swing.
      const sw = Math.sin(t * 2.4)
      p.headRx = 0.25
      p.shLz = 0.2 + sw * 0.1
      p.shRz = -0.2 + sw * 0.1
      p.elLx = -0.3
      p.elRx = -0.3
      p.hipLx = -0.2 + sw * 0.15
      p.hipRx = 0.1 - sw * 0.15
      p.knLx = 0.3
      p.knRx = 0.25
      p.anLx = 0.5
      p.anRx = 0.5
      break
    }
    case 'sit': {
      p.hipsY = -0.3
      p.hipLx = -1.5
      p.hipRx = -1.5
      p.knLx = 1.5
      p.knRx = 1.5
      p.spineRx = 0.08
      p.shLx = -0.5
      p.shRx = -0.5
      p.elLx = -0.6
      p.elRx = -0.6
      break
    }
    case 'flat': {
      // Arms tight to the body, legs together: ready to be swiped like a card.
      p.shLz = 0.02
      p.shRz = -0.02
      p.elLx = 0
      p.elRx = 0
      p.hipLz = 0
      p.hipRz = 0
      p.anLx = 0.2
      p.anRx = 0.2
      break
    }
    case 'reach': {
      // Both arms up, grabbing something overhead.
      p.shLx = -2.9
      p.shRx = -2.9
      p.shLz = 0.25
      p.shRz = -0.25
      p.elLx = -0.15
      p.elRx = -0.15
      p.headRx = -0.35
      p.anLx = 0.3
      p.anRx = 0.3
      break
    }
  }
}

// ---------- pointer reactions ----------

export type ReactionId = 'hop' | 'wave' | 'giggle' | 'spin' | 'thumbsUp' | 'highfive' | 'annoyed' | 'footTap' | 'lookAround' | 'glasses' | 'stretch'

export const reactionDuration: Record<ReactionId, number> = {
  hop: 0.55,
  wave: 1.6,
  giggle: 1.3,
  spin: 0.85,
  thumbsUp: 1.2,
  highfive: 1.0,
  annoyed: 2.2,
  footTap: 2.4,
  lookAround: 2.6,
  glasses: 1.9,
  stretch: 2.8,
}

export interface ReactionFrame {
  pose: Partial<Pose>
  /** Extra vertical offset of the whole character (hops). */
  lift: number
  /** Extra yaw added on top of facing (spins). */
  yaw: number
  /** Squash on the body: <1 squashes, >1 stretches. */
  squash: number
  /** 0..1 how far the toes of his right foot are lifted, heel down. */
  tap: number
  /** Channels this reaction takes over; anything else keeps moving underneath. */
  over?: readonly Channel[]
}

const RIGHT_ARM: readonly Channel[] = ['shRx', 'shRy', 'shRz', 'elRx', 'elRy', 'hdRx', 'hdRz', 'fgR', 'thR']
const LEFT_ARM: readonly Channel[] = ['shLx', 'shLy', 'shLz', 'elLx', 'elLy', 'hdLx', 'hdLz', 'fgL', 'thL']
const BOTH_ARMS: readonly Channel[] = [...LEFT_ARM, ...RIGHT_ARM]

export function reactionFrame(id: ReactionId, t: number, out: ReactionFrame) {
  out.pose = {}
  out.lift = 0
  out.yaw = 0
  out.squash = 1
  out.tap = 0
  out.over = undefined
  const d = reactionDuration[id]
  const k = clamp01(t / d)
  switch (id) {
    case 'hop': {
      const air = clamp01((t - 0.1) / 0.32)
      out.lift = air > 0 && air < 1 ? 4 * 0.22 * air * (1 - air) : 0
      out.squash = t < 0.1 ? 1 - (t / 0.1) * 0.12 : air < 1 ? 1.06 : 1 - (1 - clamp01((t - 0.42) / 0.13)) * 0.1
      out.pose = { shLz: 0.5 * Math.sin(k * Math.PI), shRz: -0.5 * Math.sin(k * Math.PI), knLx: air > 0 && air < 1 ? 0.5 : 0.2, knRx: air > 0 && air < 1 ? 0.5 : 0.2 }
      break
    }
    case 'wave': {
      // Upper arm out to the side, forearm up, an open hand rocking from the elbow.
      const w = Math.sin(t * 10.5) * Math.min(1, t / 0.3)
      out.over = RIGHT_ARM
      out.pose = { shRx: -1.2, shRy: -0.29 + w * 0.12, shRz: -1.1 - w * 0.06, elRx: -1.89, elRy: 0.43 + w * 0.16, hdRx: 0.09, hdRz: -0.18 + w * 0.26, fgR: 0.03, thR: -0.25, headRz: 0.09, chestRz: 0.05, spineRz: 0.02 }
      break
    }
    case 'giggle': {
      const shake = Math.sin(t * 30) * (1 - k)
      out.over = BOTH_ARMS
      out.pose = { chestRz: shake * 0.03, spineRx: 0.2, chestRx: 0.1 + shake * 0.02, shLx: -0.3, shRx: -0.3, elLx: -1.75, elRx: -1.75, shLy: -0.75, shRy: 0.75, shLz: 0.22, shRz: -0.22, fgL: 0.35, fgR: 0.35, headRx: -0.12 + shake * 0.05, hipsY: -0.015 + shake * 0.006 }
      out.squash = 1 + shake * 0.008
      break
    }
    case 'spin': {
      out.yaw = smooth(k) * Math.PI * 2
      out.lift = Math.sin(k * Math.PI) * 0.18
      const open = Math.sin(k * Math.PI)
      out.pose = { shLz: 0.95 * open, shRz: -0.95 * open, elLx: -0.3 * open, elRx: -0.3 * open, knLx: 0.35 * open, knRx: 0.7 * open, hipRx: -0.35 * open }
      break
    }
    case 'thumbsUp': {
      // A fist with the thumb up, held out toward the viewer, with a small nod.
      const nod = Math.sin(clamp01((t - 0.35) / 0.45) * Math.PI)
      out.over = RIGHT_ARM
      out.pose = { shRx: -0.75, shRz: -0.2, shRy: 0.12, elRx: -1.25, hdRx: 0.1, fgR: 1, thR: -0.9, chestRy: 0.12, headRz: 0.06, headRx: nod * 0.14 }
      break
    }
    case 'highfive': {
      const up = Math.sin(k * Math.PI)
      out.lift = Math.max(0, up - 0.3) * 0.14
      out.over = RIGHT_ARM
      out.pose = { shRx: -1.79, shRy: 0.54, shRz: -0.58, elRx: -1.18, elRy: 0.85, hdRx: 0.3, fgR: 0.02, thR: -0.3, chestRy: 0.12, knLx: 0.2 * up, knRx: 0.4 * up }
      break
    }
    case 'annoyed': {
      // Arms folded, weight on one leg, toes tapping.
      out.tap = Math.max(0, Math.sin(t * 9))
      out.over = BOTH_ARMS
      out.pose = { shRx: -0.47, shRy: 1.16, shRz: 0.07, elRx: -1.56, elRy: -0.42, hdRx: 0.06, hdRz: 0.6, shLx: -0.56, shLy: -1.19, shLz: 0.05, elLx: -1.6, elLy: 0.62, hdLx: 0.18, hdLz: -0.6, fgL: 0.2, fgR: 0.2, headRx: 0.1, headRz: 0.07, hipsX: 0.03, hipsRz: 0.05, spineRz: -0.05 }
      break
    }
    case 'footTap': {
      // Hands on hips, tapping.
      out.tap = Math.max(0, Math.sin(t * 9))
      out.over = BOTH_ARMS
      out.pose = { shRx: 0.92, shRy: 0.27, shRz: -0.56, elRx: -1.8, elRy: -0.3, hdRz: 0.11, shLx: 0.92, shLy: -0.27, shLz: 0.56, elLx: -1.8, elLy: 0.3, hdLz: -0.11, fgL: 0.25, fgR: 0.25, headRz: 0.05, hipsX: 0.028, hipsRz: 0.045, spineRz: -0.045 }
      break
    }
    case 'lookAround': {
      const look = Math.sin(t * 2.4)
      out.pose = { headRy: look * 0.5, neckRy: look * 0.2, chestRy: look * 0.12, headRx: -0.05 }
      break
    }
    case 'glasses': {
      // Pushes his glasses back up his nose with one finger.
      const push = Math.sin(clamp01((t - 0.7) / 0.35) * Math.PI)
      out.over = RIGHT_ARM
      out.pose = { shRx: -1.61, shRy: 0.43, shRz: 0.04, elRx: -1.57 - push * 0.04, elRy: -1.51, hdRz: -0.09, fgR: 0.16, thR: 0.5, headRx: 0.12 - push * 0.09, neckRx: 0.04 }
      break
    }
    case 'stretch': {
      // Rolls his shoulders back and eases his neck to each side.
      const roll = Math.sin(k * Math.PI)
      out.pose = { chestRx: -0.12 * roll, spineRx: -0.05 * roll, shLx: 0.35 * roll, shRx: 0.35 * roll, shLz: 0.14 * roll, shRz: -0.14 * roll, elLx: -0.3 * roll, elRx: -0.3 * roll, headRz: Math.sin(k * Math.PI * 2) * 0.24, headRx: 0.05 * roll }
      break
    }
  }
}
