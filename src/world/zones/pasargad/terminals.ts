// The card terminals: one family of simple shapes, none of them a real model.

import { box, chip, cylinder, type Piece } from './pieces'
import { KEY, NAVY, PAPER } from './palette'

/** Where a terminal's screen sits, for the lit panel that is drawn over it. */
export const SCREEN_AT = { y: 0.17, z: 0.08, size: [0.33, 0.2, 0.02] as [number, number, number] }

const keypad = (x: number, y: number, z: number, top: number) =>
  Array.from({ length: 9 }, (_, k) => chip([0.075, 0.05, 0.03], KEY, { at: [x + ((k % 3) - 1) * 0.11, y + top - Math.floor(k / 3) * 0.085, z + 0.075] }))

export type TerminalKind = 'pocket' | 'roll' | 'counter'

/** A terminal facing the camera, 0.42 wide, centred on `at`. */
export function terminal([x, y, z]: [number, number, number], kind: TerminalKind = 'pocket'): Piece[] {
  const body = [box([0.42, 0.64, 0.14], NAVY, { at: [x, y, z], radius: 0.05 }), ...keypad(x, y, z, -0.07)]
  // A paper roll in a hump on top, with a little paper showing.
  if (kind === 'roll')
    body.push(
      cylinder(0.1, 0.1, 0.34, NAVY, { at: [x, y + 0.3, z - 0.02], turn: [0, 0, Math.PI / 2] }),
      chip([0.24, 0.1, 0.012], PAPER, { at: [x, y + 0.42, z + 0.03], ink: true }),
    )
  // A countertop model: wider at the foot, with a card slot down its side.
  if (kind === 'counter')
    body.push(box([0.5, 0.16, 0.2], NAVY, { at: [x, y - 0.27, z], radius: 0.05 }), box([0.07, 0.44, 0.18], '#3b4d70', { at: [x + 0.23, y + 0.04, z], radius: 0.02 }))
  return body
}
