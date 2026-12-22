// The one terminal the visitor follows: off the wall, through every check, onto the shop's
// counter, where it takes its first payment. Its four lights are the four steps it has passed.

import { useRef } from 'react'
import { Color, MathUtils, type Group } from 'three'
import { Label } from '../kit'
import { useZoneFrame } from '../slot'
import { Batch } from './Batch'
import { box, chip, cylinder } from './pieces'
import { Cells, type Cell } from './Cells'
import { LABELS } from './labels'
import { STEPS, travellerPosition } from './layout'
import { CREAM, DONE, NAVY, PAPER, WAITING } from './palette'
import { paymentNow } from './payment'
import { eased, hesamX, walked } from './progress'
import { useShop } from './shops'
import { SCREEN_AT } from './terminals'

const { lerp } = MathUtils

const body = () => [
  box([0.42, 0.64, 0.14], NAVY, { radius: 0.05 }),
  cylinder(0.09, 0.09, 0.32, NAVY, { at: [0, 0.29, -0.04], turn: [0, 0, Math.PI / 2] }),
]
const receipt = () => [
  box([0.28, 0.72, 0.02], PAPER, { at: [0, 0.36, 0], radius: 0.004 }),
  ...[0.6, 0.52, 0.44, 0.28].map((y, i) => chip([i === 3 ? 0.2 : 0.16 - i * 0.02, 0.025, 0.004], NAVY, { at: [0, y, 0.012] })),
]
const tag = () => [box([0.72, 0.24, 0.03], CREAM, { radius: 0.014 }), chip([0.02, 0.12, 0.02], NAVY, { at: [0, 0.17, 0] })]

const cells: Cell[] = [
  { at: [0, SCREEN_AT.y, 0.07], size: [0.35, 0.21, 0.03] },
  ...STEPS.map((_, i): Cell => ({ at: [-0.09 + (i % 2) * 0.18, -0.06 - Math.floor(i / 2) * 0.14, 0.07], size: [0.13, 0.09, 0.03] })),
]
const waiting = new Color(WAITING)
const done = new Color(DONE)
const unlit = new Color('#56637c')

function paint(index: number, out: Color) {
  if (index > 0) {
    out.copy(hesamX() >= STEPS[index - 1] ? done : unlit)
    return
  }
  const payment = paymentNow()
  if (payment) out.copy(payment.approved ? done : waiting)
  else out.lerpColors(waiting, done, walked(14.6, 14.8))
}

export default function Traveller() {
  const root = useRef<Group>(null)
  const paper = useRef<Group>(null)
  const name = useRef<Group>(null)
  const approved = useRef<Group>(null)
  const shop = useShop()
  useZoneFrame(({ clock }) => {
    if (!root.current || !paper.current || !name.current || !approved.current) return
    travellerPosition(root.current.position, clock.elapsedTime)
    root.current.scale.setScalar(lerp(1, 1.25, eased(3.4, 4.6)))
    const payment = paymentNow()
    const printed = payment ? payment.printed : eased(22.9, 23.3)
    paper.current.visible = printed > 0
    paper.current.scale.y = Math.max(0.01, printed)
    approved.current.visible = payment ? payment.approved : hesamX() >= 22.9
    // The shop's name hangs from it until it stands in the shop.
    const shown = walked(2, 2.3) * (1 - walked(20.4, 20.8))
    name.current.visible = shown > 0
    name.current.scale.setScalar(Math.max(0.01, shown))
  })
  return (
    <group ref={root}>
      <Batch make={body} />
      <Cells cells={cells} paint={paint} />
      <group ref={approved} position={[0, SCREEN_AT.y, 0.09]}>
        <Label ink fontSize={0.075}>
          {LABELS.approved}
        </Label>
      </group>
      {/* It leans out from under the awning. */}
      <group ref={paper} position={[0, 0.34, -0.02]} rotation={[0.42, 0, 0]}>
        <Batch make={receipt} />
      </group>
      <group ref={name} position={[0, -0.5, 0.09]}>
        <Batch make={tag} />
        <Label ink position={[0, 0, 0.02]} fontSize={0.15}>
          {shop.name}
        </Label>
      </group>
    </group>
  )
}
