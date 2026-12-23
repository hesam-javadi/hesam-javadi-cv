// Everything in the area is timed by where he stands, so it all runs backwards when he does.

import { MathUtils } from 'three'
import { driver } from '../../character/driver'
import { conductor } from '../../conductor/conductor'
import { zones } from '../../conductor/timeline'
import { clamp01 } from '../kit'

const [originX, originY] = zones.pasargad.origin

/** Where he stands, in the area's own units. */
export const hesamX = () => driver.position.x - originX
export const hesamY = () => driver.position.y - originY

/** 0..1 as he walks from `a` to `b`. With reduced motion it switches over halfway instead. */
export function walked(a: number, b: number) {
  const x = hesamX()
  if (conductor.reducedMotion) return x >= (a + b) / 2 ? 1 : 0
  return clamp01((x - a) / (b - a))
}

/** The same, starting and stopping softly. */
export const eased = (a: number, b: number) => MathUtils.smoothstep(walked(a, b), 0, 1)

/** A slow sway for things that float; still with reduced motion. */
export const sway = (time: number, amount: number) => (conductor.reducedMotion ? 0 : Math.sin(time * 2) * amount)
