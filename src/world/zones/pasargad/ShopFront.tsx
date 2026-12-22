// A merchant's shop. Its shutter rolls up when the terminal, now registered, arrives; then it
// takes its first card payment. Hesam only passes by: the shop has its own shopkeeper.

import { useMemo, useRef } from 'react'
import { Color, MathUtils, type Group } from 'three'
import { OUTLINE } from '../../character/toon'
import { Label } from '../kit'
import { useZoneFrame } from '../slot'
import { Batch } from './Batch'
import { box, chip } from './pieces'
import { Cells, type Cell } from './Cells'
import { LABELS } from './labels'
import { BRICK, CREAM, DONE, INTERIOR, NAVY, PAPER, PAVEMENT, PAVEMENT_SIDE, SCREEN, WAITING } from './palette'
import { hasPaid, paymentNow } from './payment'
import { Customer, Shopkeeper } from './People'
import { eased, walked } from './progress'
import { useShop } from './shops'

const COUNTER = [20.95, 0.9, -1.6] as const
const MORTAR = '#c07f54'

const pavement = () => [
  box([6.8, 0.5, 2.4], PAVEMENT_SIDE, { at: [20.8, 0.24, 0], radius: 0.08 }),
  box([6.84, 0.14, 2.44], PAVEMENT, { at: [20.8, 0.43, 0], radius: 0.06 }),
]

const building = () => [
  box([3.9, 3.9, 0.3], BRICK, { at: [0, 1.95, -0.7], radius: 0.06 }),
  ...[-1.78, 1.78].flatMap((x) => [
    box([0.35, 3.9, 1], BRICK, { at: [x, 1.95, -0.1], radius: 0.06 }),
    ...Array.from({ length: 9 }, (_, i) => chip([i % 2 ? 0.16 : 0.22, 0.03, 0.02], MORTAR, { at: [x + (i % 2 ? 0.05 : -0.03), 0.7 + i * 0.34, 0.4] })),
  ]),
  box([3.0, 0.62, 0.12], CREAM, { at: [0, 3.42, 0.5], radius: 0.05 }),
  box([3.1, 0.8, 0.5], CREAM, { at: [COUNTER[0] - 20.4, COUNTER[1], COUNTER[2] + 2.6], radius: 0.05 }),
  ...[-1, 0, 1].map((i) => chip([0.8, 0.46, 0.02], '#f0dcbc', { at: [0.55 + i * 0.98, 0.92, 1.255] })),
]
const interior = () => [
  chip([3.2, 2.1, 0.05], INTERIOR, { at: [0, 1.6, -0.5] }),
  chip([3.2, 0.5, 0.02], '#f3c878', { at: [0, 0.8, -0.46] }),
]
const shutter = () => [
  box([3.2, 2.1, 0.1], '#a9b4c2', { radius: 0.03 }),
  ...Array.from({ length: 9 }, (_, i) => chip([3.1, 0.035, 0.02], '#7f8b9b', { at: [0, -0.88 + i * 0.22, 0.06] })),
]
const notice = () => [box([1.8, 0.4, 0.06], WAITING, { radius: 0.02 })]

const STRIPES = 6
const awning = (color: string) => () =>
  Array.from({ length: STRIPES }, (_, i) => box([0.62, 0.07, 0.9], i % 2 ? '#ffffff' : color, { at: [-1.55 + i * 0.62, 2.78, 0.85], turn: [0.4, 0, 0], radius: 0.03 }))

function Shop() {
  const roll = useRef<Group>(null)
  const sign = useRef<Group>(null)
  const goods = useRef<Group>(null)
  const shop = useShop()
  const makeAwning = useMemo(() => awning(shop.awning), [shop])
  useZoneFrame(() => {
    if (!roll.current || !sign.current || !goods.current) return
    const open = eased(18.4, 20.4)
    roll.current.scale.y = MathUtils.lerp(1, 0.06, open)
    roll.current.position.y = MathUtils.lerp(1.6, 2.55, open)
    // The notice rides up with the shutter and is rolled away with it.
    const shown = 1 - MathUtils.smoothstep(open, 0.35, 0.6)
    sign.current.visible = shown > 0
    sign.current.position.y = 1.75 + open * 0.8
    sign.current.scale.setScalar(Math.max(0.01, shown))
    goods.current.visible = open > 0.25
    goods.current.scale.y = Math.max(0.01, MathUtils.smoothstep(open, 0.25, 0.45))
  })
  return (
    <group>
      <group position={[20.4, 0, -2.6]}>
        <Batch make={building} outline={OUTLINE.prop} />
        <Batch make={interior} outline={0} glow />
        <group ref={roll} position={[0, 1.6, 0.25]}>
          <Batch make={shutter} />
        </group>
        <group ref={sign} position={[-0.4, 1.75, 0.36]}>
          <Batch make={notice} />
          <Label ink position={[0, 0, 0.05]} fontSize={0.21}>
            {LABELS.openingSoon}
          </Label>
        </group>
        <Batch make={makeAwning} />
        <Label ink position={[0, 3.42, 0.58]} fontSize={0.38}>
          {shop.name}
        </Label>
      </group>
      <group ref={goods} position={[COUNTER[0], COUNTER[1] + 0.4, COUNTER[2]]}>
        <Batch make={shop.goods} />
      </group>
    </group>
  )
}

// ---------- the payment's route ----------

const STOP = '#56637c'
const stopX = (i: number) => -0.93 + i * 0.62
const board = () => [
  box([0.16, 3, 0.16], NAVY, { at: [0, -1.5, -0.1] }),
  box([2.6, 1, 0.12], SCREEN, { radius: 0.05 }),
  chip([1.86, 0.05, 0.02], STOP, { at: [0, 0.14, 0.07] }),
]
/** Whose payment it is. The shop's own sign leaves the screen, or goes behind the resume card, while he can still pay. */
const plate = (color: string) => () => [
  box([1.5, 0.46, 0.1], color, { radius: 0.05 }),
  chip([1.36, 0.32, 0.02], CREAM, { at: [0, 0, 0.055] }),
]
const stops: Cell[] = LABELS.route.map((_, i) => ({ at: [stopX(i), 0.14, 0.09], size: [0.28, 0.28, 0.05] }))
const off = new Color(STOP)
const moving = new Color(WAITING)
const arrived = new Color(DONE)

function light(index: number, out: Color) {
  const payment = paymentNow()
  if (payment) out.copy(payment.approved ? arrived : payment.stop === index ? moving : off)
  else out.copy(hasPaid() || walked(22.2, 22.9) * 4 > index + 0.2 ? arrived : off)
}

function RouteBoard() {
  const shop = useShop()
  const makePlate = useMemo(() => plate(shop.awning), [shop])
  return (
    <group position={[24, 3, -2.8]}>
      <Batch make={board} />
      <group position={[0, 0.71, 0]}>
        <Batch make={makePlate} />
        <Label ink position={[0, 0, 0.08]} fontSize={0.27}>
          {shop.name}
        </Label>
      </group>
      <Cells cells={stops} paint={light} />
      {LABELS.route.map((name, i) => (
        <Label key={name} position={[stopX(i), -0.22, 0.09]} fontSize={0.135} color={PAPER} outlineWidth={0}>
          {name}
        </Label>
      ))}
    </group>
  )
}

export default function ShopFront() {
  return (
    <group>
      <Batch make={pavement} outline={OUTLINE.prop} />
      <Shop />
      <Shopkeeper />
      <Customer />
      <RouteBoard />
    </group>
  )
}
