import type { Vector3 } from 'three'
import type { TransitionSpec, ZoneSpec } from '../conductor/timeline'
import type { CharacterDriver } from '../character/driver'
import type { Framing } from '../framing'

export interface TransitionContext {
  spec: TransitionSpec
  from: ZoneSpec
  to: ZoneSpec
  /** Where the character stands at the end of the previous zone / start of the next (world). */
  start: Vector3
  end: Vector3
  /** Camera framing at the end of the previous zone and the start of the next. */
  fromFraming: Framing
  toFraming: Framing
  driver: CharacterDriver
  framing: Framing
  time: number
}

/** A transition choreography: a pure function of local progress (0..1) that writes the driver and framing. */
export type Choreography = (t: number, ctx: TransitionContext) => void

/** A named moment in a scene change, at local progress `at` (between 0 and 1), for sound and effects. */
export interface SceneCue {
  at: number
  cue: string
}

export const clamp01 = (v: number) => Math.min(Math.max(v, 0), 1)
export const smoothstep = (t: number) => {
  const x = clamp01(t)
  return x * x * (3 - 2 * x)
}
export const easeOutBack = (t: number, s = 1.7) => {
  const x = clamp01(t) - 1
  return 1 + (s + 1) * x * x * x + s * x * x
}
export const easeInQuad = (t: number) => clamp01(t) ** 2
export const range = (t: number, a: number, b: number) => clamp01((t - a) / (b - a))
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t
