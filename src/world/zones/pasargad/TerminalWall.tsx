// PEP's wall of card terminals. Each wakes up as he passes; the dark gap is where the one he
// takes along was hanging.

import { Color } from 'three'
import { OUTLINE } from '../../character/toon'
import { Label } from '../kit'
import { Batch } from './Batch'
import { box } from './pieces'
import { Cells, type Cell } from './Cells'
import { LABELS } from './labels'
import { TRAVELLER, spot } from './layout'
import { CREAM, DONE, NAVY, SCREEN } from './palette'
import { walked } from './progress'
import { SCREEN_AT, terminal, type TerminalKind } from './terminals'

const slots = Array.from({ length: 18 }, (_, i) => i).filter((i) => i !== TRAVELLER)
const KINDS: TerminalKind[] = ['pocket', 'counter', 'pocket', 'roll', 'pocket']

const board = () => [
  box([3.9, 3, 0.2], CREAM, { at: [2.4, 2.3, -2.6], radius: 0.1 }),
  ...[0.9, 3.9].map((x) => box([0.2, 1, 0.2], NAVY, { at: [x, 0.4, -2.7] })),
]
const terminals = () => slots.flatMap((i) => terminal(spot(i), KINDS[(i * 2) % KINDS.length]))

const screens: Cell[] = slots.map((i) => {
  const [x, y, z] = spot(i)
  return { at: [x, y + SCREEN_AT.y, z + SCREEN_AT.z], size: SCREEN_AT.size }
})

const off = new Color(SCREEN)
const on = new Color(DONE)
const wake = (index: number, out: Color) => {
  const x = screens[index].at[0]
  out.lerpColors(off, on, walked(x - 0.9, x - 0.5))
}

export default function TerminalWall() {
  return (
    <group>
      <Batch make={board} outline={OUTLINE.prop} />
      <Batch make={terminals} />
      <Cells cells={screens} paint={wake} />
      <Label ink position={[2.4, 3.55, -2.48]} fontSize={0.27}>
        {LABELS.wall}
      </Label>
    </group>
  )
}
