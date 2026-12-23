// Positions that more than one part of the area needs, in the area's own units.

import { MathUtils, type Vector3 } from 'three'
import { eased, hesamX, hesamY, sway } from './progress'

const { lerp } = MathUtils

/** The middle of each key; the check is done when he gets there. */
export const CHECK_X = [7.1, 8.6, 10.1]

const COLUMNS = 6
/** Where a terminal hangs on the wall. */
export const spot = (i: number): [number, number, number] => [0.98 + (i % COLUMNS) * 0.57, 1.3 + Math.floor(i / COLUMNS) * 0.78, -2.42]

/** The last one in the middle row travels with him. */
export const TRAVELLER = 11
const TRAVELLER_SPOT = spot(TRAVELLER)

/** Standing on the counter, to the right of the customer. */
const COUNTER_SPOT = [22.25, 1.69, -1.44] as const
/** Where each of the terminal's four lights turns on. */
export const STEPS = [...CHECK_X, 14.8]

/** Where the terminal is, for anything that flies to it. */
export function travellerPosition(out: Vector3, time: number) {
  const lift = eased(3.4, 4.6)
  const dock = eased(20.6, 21.8)
  const [wx, wy, wz] = TRAVELLER_SPOT
  const [cx, cy, cz] = COUNTER_SPOT
  // Lower over the keypad, so it leaves the jigsaw pieces in view.
  const height = lerp(1.5, 0.78, eased(5.3, 6.5) * (1 - eased(10.8, 11.8)))
  const floatY = hesamY() + height + sway(time, 0.04)
  return out.set(
    lerp(lerp(wx, hesamX() - 1, lift), cx, dock),
    lerp(lerp(wy, floatY, lift), cy, dock),
    lerp(lerp(wz, -0.7, lift), cz, dock),
  )
}
