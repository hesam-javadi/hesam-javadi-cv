// Procedural pose clips. A pose is a flat record of joint channels (radians, plus a
// hips height offset). Clips are pure functions of time/phase so they blend cleanly.
//
// Axis conventions (character faces +z):
//   limb rotation about x: negative swings the limb forward, positive swings it back.
//   elbows bend with negative x, knees bend with positive x.
//   arm raise sideways: left arm +z, right arm -z. Head pitch: +x looks down.

export const CHANNELS = [
  'hipsY', 'hipsRx', 'hipsRy', 'hipsRz',
  'spineRx', 'spineRy', 'spineRz',
  'chestRx', 'chestRy', 'chestRz',
  'neckRx', 'neckRy',
  'headRx', 'headRy', 'headRz',
  'shLx', 'shLy', 'shLz', 'elLx', 'elLy', 'hdLx', 'hdLz',
  'shRx', 'shRy', 'shRz', 'elRx', 'elRy', 'hdRx', 'hdRz',
  'hipLx', 'hipLz', 'knLx', 'anLx',
  'hipRx', 'hipRz', 'knRx', 'anRx',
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

export function idlePose(p: Pose, t: number) {
  const breath = Math.sin(t * 1.7)
  const shift = Math.sin(t * 0.55)
  p.hipsY = breath * 0.004
  p.hipsRz = shift * 0.025
  p.spineRz = -shift * 0.015
  p.spineRx = 0.02
  p.chestRx = breath * 0.015
  p.headRz = -shift * 0.02
  p.shLz = 0.13 + breath * 0.012
  p.shRz = -0.13 - breath * 0.012
  p.shLx = 0.05
  p.shRx = 0.05
  p.elLx = -0.22
  p.elRx = -0.22
  p.hipLz = 0.035
  p.hipRz = -0.035
  p.knLx = 0.04 + Math.max(0, shift) * 0.05
  p.knRx = 0.04 + Math.max(0, -shift) * 0.05
}

/** Walk/run cycle. `phase` advances with distance travelled so feet never slide. */
export function walkPose(p: Pose, phase: number, intensity: number) {
  const s = Math.sin(phase)
  const c = Math.cos(phase)
  const amp = 0.5 + intensity * 0.22
  p.hipLx = -s * amp
  p.hipRx = s * amp
  p.knLx = 0.1 + (0.75 + intensity * 0.4) * Math.max(0, c)
  p.knRx = 0.1 + (0.75 + intensity * 0.4) * Math.max(0, -c)
  p.anLx = -(p.hipLx + p.knLx) * 0.45
  p.anRx = -(p.hipRx + p.knRx) * 0.45
  p.hipLz = 0.02
  p.hipRz = -0.02
  p.hipsY = -0.03 - intensity * 0.02 + Math.cos(phase * 2) * (0.025 + intensity * 0.015)
  p.hipsRy = s * 0.12
  p.hipsRz = -c * 0.03
  p.spineRx = 0.06 + intensity * 0.12
  p.chestRy = -s * (0.16 + intensity * 0.06)
  p.headRx = -p.spineRx * 0.8
  p.headRy = -p.chestRy * 0.5
  p.shLx = s * (0.5 + intensity * 0.3)
  p.shRx = -s * (0.5 + intensity * 0.3)
  p.shLz = 0.1
  p.shRz = -0.1
  p.elLx = -0.42 - (0.25 + intensity * 0.6) * Math.max(0, -s)
  p.elRx = -0.42 - (0.25 + intensity * 0.6) * Math.max(0, s)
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
}

/** Absorbing a landing; `amount` is 0..1. */
export function landingDelta(amount: number): Partial<Pose> {
  return {
    hipsY: -0.12 * amount,
    hipLx: -0.45 * amount,
    hipRx: -0.45 * amount,
    knLx: 0.85 * amount,
    knRx: 0.85 * amount,
    anLx: -0.4 * amount,
    anRx: -0.4 * amount,
    spineRx: 0.3 * amount,
    shLz: 0.5 * amount,
    shRz: -0.5 * amount,
    headRx: -0.15 * amount,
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
      p.hipsY = b * 0.06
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
      p.hipsY = -0.18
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
      p.hipsY = -0.24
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

export type ReactionId = 'hop' | 'wave' | 'giggle' | 'spin' | 'thumbsUp' | 'highfive' | 'annoyed' | 'footTap' | 'lookAround'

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
}

export interface ReactionFrame {
  pose: Partial<Pose>
  /** Extra vertical offset of the whole character (hops). */
  lift: number
  /** Extra yaw added on top of facing (spins). */
  yaw: number
  /** Squash on the body: <1 squashes, >1 stretches. */
  squash: number
}

export function reactionFrame(id: ReactionId, t: number, out: ReactionFrame) {
  out.pose = {}
  out.lift = 0
  out.yaw = 0
  out.squash = 1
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
      const w = Math.sin(t * 11)
      out.pose = { shRz: -2.55 - w * 0.18, shRx: -0.25, elRx: -0.35, hdRz: w * 0.3, headRz: 0.08, chestRz: -0.05 }
      break
    }
    case 'giggle': {
      const shake = Math.sin(t * 34) * (1 - k)
      out.pose = { chestRz: shake * 0.05, spineRx: 0.25, shLx: -0.55, shRx: -0.55, elLx: -1.5, elRx: -1.5, shLz: 0.25, shRz: -0.25, headRx: -0.25 + shake * 0.05 }
      out.squash = 1 + shake * 0.02
      break
    }
    case 'spin': {
      out.yaw = smooth(k) * Math.PI * 2
      out.lift = Math.sin(k * Math.PI) * 0.18
      out.pose = { shLz: 1.2 * Math.sin(k * Math.PI), shRz: -1.2 * Math.sin(k * Math.PI) }
      break
    }
    case 'thumbsUp': {
      // A confident thumbs-up toward the viewer, with a little lean into it.
      const up = Math.sin(clamp01(t / 0.35) * Math.PI * 0.5) * (1 - clamp01((t - 0.9) / 0.3))
      out.pose = { shRx: -1.45 * up, shRz: 0.12 * up, elRx: -1.35 * up, hdRz: -0.2 * up, chestRy: 0.18 * up, spineRx: -0.05 * up, headRz: 0.08 * up }
      out.lift = Math.sin(clamp01(t / 0.3) * Math.PI) * 0.06
      break
    }
    case 'highfive': {
      const up = Math.sin(k * Math.PI)
      out.lift = up * 0.12
      out.pose = { shRx: -2.6 * up, shRz: -0.35 * up, elRx: -0.1, chestRy: -0.25 * up }
      break
    }
    case 'annoyed': {
      const tap = Math.max(0, Math.sin(t * 9))
      out.pose = { shLx: -0.75, shRx: -0.75, shLy: -0.5, shRy: 0.5, elLx: -2.0, elRx: -2.0, elLy: 0.6, elRy: -0.6, headRx: 0.12, hipRx: -0.15, anRx: -0.35 * tap }
      break
    }
    case 'footTap': {
      const tap = Math.max(0, Math.sin(t * 10))
      out.pose = { hipRx: -0.15, anRx: -0.4 * tap, shLz: 0.25, shRz: -0.25, elLx: -1.2, hdLx: 0.4, headRz: 0.06 }
      break
    }
    case 'lookAround': {
      out.pose = { headRy: Math.sin(t * 2.4) * 0.7, neckRy: Math.sin(t * 2.4) * 0.2, headRx: -0.05 }
      break
    }
  }
}
