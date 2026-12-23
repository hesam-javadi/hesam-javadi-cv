// Where his feet go. The gait answers one question: for a given moment of the step cycle, where is
// each foot, relative to him? While a foot carries weight it moves back exactly as fast as he
// moves forward, so on screen it stays put. The animator then bends the legs to reach.

import { ANKLE_Y, BALL_Z, HEEL_Z } from './rig'

export interface FootPose {
  /** Ankle position in the character's own space. */
  x: number
  y: number
  z: number
  /** Sole pitch (positive = up on the toes, negative = on the heel), and turn-out. */
  pitch: number
  yaw: number
  /** Bend at the ball of the foot, keeping the toes flat while the heel lifts. */
  toe: number
  /** Extra height while it swings. */
  lift: number
}

export const footPose = (): FootPose => ({ x: 0, y: ANKLE_Y, z: 0, pitch: 0, yaw: 0, toe: 0, lift: 0 })

const clamp01 = (t: number) => Math.min(1, Math.max(0, t))
const smooth = (t: number) => t * t * (3 - 2 * t)
const ease = (a: number, b: number, v: number) => smooth(clamp01((v - a) / (b - a)))

/** How far he covers while one foot is down, at most: what his legs can reach. */
const REACH = 0.92
/** The foot lands a little closer to him than where it leaves the ground. */
const BIAS = -0.035
/** Half the distance between his feet, walking and standing. */
const TRACK = 0.062
export const STANCE_X = 0.098
export const STANCE_YAW = 0.16

export interface Gait {
  /** Ground covered per cycle (two steps), in the character's own units. */
  stride: number
  /** Share of the cycle a foot is on the ground: over half walking, under half running. */
  stance: number
  /** 0 = barely moving, 1 = full stride. */
  effort: number
  /** 0 = walking, 1 = running. */
  run: number
}

/**
 * The gait for a speed (his own units per second). Slow steps are short; as he speeds up they
 * lengthen until his legs reach no further, then the feet spend less time on the ground.
 */
export function gaitFor(speed: number, out: Gait, legs = 1) {
  const run = ease(4.3, 6.4, speed)
  out.run = run
  out.stance = 0.64 - 0.13 * ease(1, 3.9, speed) - 0.12 * run
  const reach = REACH * legs * Math.min(1, 0.36 + 0.64 * Math.pow(clamp01(speed / 3.2), 0.75))
  out.stride = reach / out.stance
  out.effort = clamp01(reach / (REACH * legs))
  return out
}

/** One foot at `phase` (0..1, 0 = it lands). `side` is +1 for his left. */
export function gaitFoot(phase: number, side: 1 | -1, g: Gait, out: FootPose) {
  const reach = g.stride * g.stance
  const mid = BIAS * g.effort
  const strike = -0.34 * g.effort * (1 - g.run * 0.7)
  const pushOff = 0.78 * g.effort
  let along: number
  let pitch: number
  let lift = 0
  if (phase < g.stance) {
    const u = phase / g.stance
    along = mid + reach * (0.5 - u)
    pitch = strike * (1 - smooth(clamp01(u / 0.2))) + pushOff * Math.pow(clamp01((u - 0.56) / 0.44), 1.7)
  } else {
    // Swing forward, leaving and meeting the ground at ground speed.
    const u = (phase - g.stance) / (1 - g.stance)
    const m = -g.stride * (1 - g.stance)
    const a = mid - reach / 2
    const b = mid + reach / 2
    const u2 = u * u
    const u3 = u2 * u
    along = (2 * u3 - 3 * u2 + 1) * a + (u3 - 2 * u2 + u) * m + (3 * u2 - 2 * u3) * b + (u3 - u2) * m
    pitch = pushOff * (1 - ease(0.05, 0.6, u)) + strike * ease(0.55, 0.95, u)
    lift = (0.035 + 0.035 * g.effort + 0.12 * g.run) * Math.pow(Math.sin(Math.PI * u), 1.3) * (1.25 - 0.5 * u)
  }
  out.x = side * TRACK
  out.yaw = side * 0.06
  out.pitch = pitch
  out.z = along
  out.lift = lift
  return out
}

/** Tip the foot over its heel or its ball, whichever is on the ground: where that puts the ankle. */
export function roll(pitch: number, out: FootPose) {
  const pivot = pitch > 0 ? BALL_Z : HEEL_Z
  const s = Math.sin(pitch)
  const c = Math.cos(pitch)
  out.z = pivot + ANKLE_Y * s - pivot * c
  out.y = ANKLE_Y * c + pivot * s
  out.pitch = pitch
  out.toe = pitch > 0 ? -pitch : 0
}
