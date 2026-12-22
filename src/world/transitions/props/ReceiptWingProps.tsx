import { useRef } from 'react'
import type { Group } from 'three'
import { driver } from '../../character/driver'
import { OUTLINE } from '../../character/toon'
import { WingRig } from '../../fx/Wing'
import { Block, Label, Part, clamp01, progressOf, range, smooth } from '../../zones/kit'
import { RECEIPT_WING } from '../layout'
import { useZoneFrame } from '../../zones/slot'
import { Batch } from '../../zones/pasargad/Batch'
import { box, cylinder } from '../../zones/pasargad/pieces'
import { DONE, NAVY } from '../../zones/pasargad/palette'
import { SCREEN_AT, terminal } from '../../zones/pasargad/terminals'

/** A card terminal on a stand, like the one in the shop he has just left. */
const kiosk = () => [
  cylinder(0.07, 0.09, 0.8, '#c9d3dc', { at: [0, 0.4, 0] }),
  box([0.7, 0.08, 0.5], NAVY, { at: [0, 0.04, 0] }),
  ...terminal([0, 1.05, 0], 'roll'),
]

function Kiosk() {
  return (
    <group position={[RECEIPT_WING.kioskX, 0, -0.25]}>
      <Batch make={kiosk} />
      <Block size={SCREEN_AT.size} radius={0.008} color={DONE} position={[0, 1.05 + SCREEN_AT.y, SCREEN_AT.z]} outline={0} />
      <Label ink position={[0, 1.05 + SCREEN_AT.y, SCREEN_AT.z + 0.02]} fontSize={0.075}>
        Printing
      </Label>
    </group>
  )
}

/** The receipt strip: prints upward out of the kiosk, then billows toward the sky. */
function ReceiptStrip() {
  const ref = useRef<Group>(null)
  const paper = useRef<Group>(null)
  useZoneFrame((state) => {
    const t = progressOf('receiptWing')
    const g = ref.current
    if (!g || !paper.current) return
    const print = smooth(range(t, 0.04, 0.28))
    const billow = range(t, 0.22, 0.42)
    g.visible = t > 0.02 && billow < 1
    const len = 0.05 + print * 2.3
    paper.current.scale.set(1, len, 1)
    paper.current.position.y = len / 2
    // The gust bends it back over his head before it turns into the wing.
    g.rotation.z = billow * 1.2 + Math.sin(state.clock.elapsedTime * 7) * 0.05 * print
    g.scale.setScalar(1 - billow * 0.3)
  })
  return (
    <group ref={ref} position={[RECEIPT_WING.kioskX, RECEIPT_WING.slotY, -0.3]}>
      <group ref={paper}>
        <Block size={[0.38, 1, 0.012]} radius={0.004} color="#fffdf6" outline={OUTLINE.small} />
      </group>
    </group>
  )
}

/** Puffs of cloud that hide the outfit change mid-flight. */
function Poof() {
  const ref = useRef<Group>(null)
  useZoneFrame(() => {
    const g = ref.current
    if (!g) return
    const t = progressOf('receiptWing')
    const k = clamp01((t - (RECEIPT_WING.swap - 0.05)) / 0.12)
    g.visible = k > 0 && k < 1
    if (!g.visible) return
    g.position.set(driver.position.x, driver.position.y + 1.0 * driver.scale, 0.3)
    g.children.forEach((c, i) => {
      const a = (i / g.children.length) * Math.PI * 2
      const r = 0.3 + k * 0.9
      c.position.set(Math.cos(a) * r, Math.sin(a) * r * 0.8, 0)
      c.scale.setScalar(Math.max(0.001, Math.sin(k * Math.PI) * 0.45))
    })
  })
  return (
    <group ref={ref} visible={false}>
      {Array.from({ length: 9 }, (_, i) => (
        <Part key={i} color="#ffffff" outline={OUTLINE.small}>
          <sphereGeometry args={[1, 14, 10]} />
        </Part>
      ))}
    </group>
  )
}

function FlyingWing() {
  const ref = useRef<Group>(null)
  useZoneFrame(() => {
    const g = ref.current
    if (!g) return
    g.position.copy(driver.position)
    g.scale.setScalar(driver.scale)
    g.rotation.y = 0.35
  })
  const open = () => {
    const t = progressOf('receiptWing')
    const inflate = smooth(range(t, 0.26, 0.44))
    const collapse = 1 - smooth(range(t, 0.9, 1))
    return t > 0 && t < 1 ? inflate * collapse : 0
  }
  return (
    <group ref={ref}>
      <WingRig variant="receipt" getOpen={() => (progressOf('receiptWing') < RECEIPT_WING.swap ? open() : 0)} />
      <WingRig variant="coral" getOpen={() => (progressOf('receiptWing') >= RECEIPT_WING.swap ? open() : 0)} />
    </group>
  )
}

export default function ReceiptWingProps() {
  return (
    <group>
      <Kiosk />
      <ReceiptStrip />
      <FlyingWing />
      <Poof />
    </group>
  )
}
