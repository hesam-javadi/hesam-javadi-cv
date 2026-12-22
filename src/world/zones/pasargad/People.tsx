// The merchant and a customer. Simple bodies of their own, so nobody mistakes them for Hesam.

import { useRef } from 'react'
import { MathUtils, type Group } from 'three'
import { useZoneFrame } from '../slot'
import { Batch } from './Batch'
import { ball, box, capsule, chip, type Piece } from './pieces'
import { CORAL, CREAM, LEAF, NAVY } from './palette'
import { paymentNow } from './payment'
import { eased, hesamX, sway } from './progress'

const TROUSERS = '#39435a'

function figure(shirt: string, skin: string, hair: string): Piece[] {
  return [
    ...[-0.1, 0.1].map((x) => capsule(0.1, 0.42, TROUSERS, { at: [x, 0.31, 0] })),
    capsule(0.23, 0.34, shirt, { at: [0, 0.84, 0] }),
    ball(0.24, skin, { at: [0, 1.38, 0] }),
    ball(0.25, hair, { at: [0, 1.46, -0.05], ink: true }),
    ...[-0.085, 0.085].map((x) => ball(0.026, NAVY, { at: [x, 1.38, 0.228], ink: false })),
    ball(0.035, skin, { at: [0, 1.33, 0.24], ink: false }),
  ]
}

/** An arm hanging from the shoulder at the origin; it is raised by turning it. */
const arm = (shirt: string, skin: string): Piece[] => [capsule(0.07, 0.26, shirt, { at: [0, -0.17, 0] }), ball(0.08, skin, { at: [0, -0.4, 0] })]

const SHOPKEEPER_SKIN = '#dca580'
const shopkeeper = () => [
  ...figure(LEAF, SHOPKEEPER_SKIN, '#3a2a20'),
  // An apron, and a moustache.
  box([0.32, 0.5, 0.06], CREAM, { at: [0, 0.76, 0.2], radius: 0.02 }),
  chip([0.15, 0.035, 0.03], '#3a2a20', { at: [0, 1.285, 0.225] }),
  capsule(0.07, 0.26, LEAF, { at: [-0.27, 0.86, 0.03], turn: [0, 0, -0.2] }),
]
const shopkeeperArm = () => arm(LEAF, SHOPKEEPER_SKIN)

const CUSTOMER_SHIRT = '#6a8fd8'
const CUSTOMER_SKIN = '#c98d68'
const customer = () => [
  ...figure(CUSTOMER_SHIRT, CUSTOMER_SKIN, '#2a2230'),
  ball(0.1, '#2a2230', { at: [0, 1.6, -0.17] }),
  capsule(0.07, 0.26, CUSTOMER_SHIRT, { at: [-0.27, 0.86, 0], turn: [0, 0, -0.15] }),
]
const customerArm = () => [...arm(CUSTOMER_SHIRT, CUSTOMER_SKIN), box([0.2, 0.3, 0.02], CORAL, { at: [0, -0.56, 0.02], radius: 0.008 }), chip([0.2, 0.05, 0.004], NAVY, { at: [0, -0.62, 0.033] })]

/** Waves once the shutter is up, until Hesam has walked on to the payment. */
export function Shopkeeper() {
  const hand = useRef<Group>(null)
  useZoneFrame(({ clock }) => {
    if (!hand.current) return
    const up = eased(20.1, 20.5) * (1 - eased(22, 22.4))
    hand.current.rotation.z = 0.2 + up * (2.5 + sway(clock.elapsedTime * 4, 0.25))
  })
  return (
    <group position={[20.6, 0.5, -2.55]}>
      <Batch make={shopkeeper} />
      <group ref={hand} position={[0.25, 1.02, 0.03]}>
        <Batch make={shopkeeperArm} />
      </group>
    </group>
  )
}

/** Stands at the counter, raises a card as Hesam arrives and holds it to the terminal. */
export function Customer() {
  const hand = useRef<Group>(null)
  useZoneFrame(() => {
    if (!hand.current) return
    const raised = eased(21.6, 21.95)
    const payment = paymentNow()
    // The walk-by payment taps once as he passes; the button's payment taps on its own clock.
    const x = hesamX()
    const tap = payment ? payment.tap : Math.max(0, 1 - Math.abs(x - 22.05) / 0.1)
    hand.current.rotation.x = -MathUtils.lerp(0.1, 1.75, raised) + tap * 0.3
  })
  return (
    <group position={[21.45, 0.5, -1]} rotation={[0, 1.75, 0]}>
      <Batch make={customer} />
      <group ref={hand} position={[0.24, 1.02, 0.03]}>
        <Batch make={customerArm} />
      </group>
    </group>
  )
}
