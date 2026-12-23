import { useRef, useState } from 'react'
import type { Group, Mesh, MeshBasicMaterial } from 'three'
import { driver } from '../../character/driver'
import { Block, Label, lerp, progressOf, range, smooth } from '../../zones/kit'
import { OUTLINE } from '../../character/toon'
import { CARD_SWIPE } from '../layout'
import { useZoneFrame } from '../../zones/slot'
import { CORAL, DONE, KEY, NAVY, SCREEN } from '../../zones/pasargad/palette'
import { Check, PaymentCard } from '../../zones/pasargad/PaymentCard'

type ScreenState = 'swipe' | 'processing' | 'approved'

/** The giant POS terminal standing between About and Pasargad. */
function Terminal() {
  const [screen, setScreen] = useState<ScreenState>('swipe')
  const glow = useRef<Mesh>(null)
  useZoneFrame((state) => {
    const t = progressOf('cardSwipe')
    const next: ScreenState = t < 0.5 ? 'swipe' : t < 0.62 ? 'processing' : 'approved'
    if (next !== screen) setScreen(next)
    if (glow.current) {
      const m = glow.current.material as MeshBasicMaterial
      const pulse = next === 'approved' ? 0.5 + Math.sin(state.clock.elapsedTime * 4) * 0.25 : next === 'processing' ? 0.6 : 0.25
      m.opacity = pulse
    }
  })
  const bg = screen === 'approved' ? DONE : SCREEN
  return (
    <group position={[CARD_SWIPE.posX, 0, 0]}>
      <Block size={[1.9, 2.35, 1.5]} radius={0.22} color={NAVY} position={[0, 1.18, 0]} />
      {/* swipe slot on top */}
      <Block size={[1.45, 0.06, 0.16]} radius={0.03} color="#05101c" position={[0, 2.36, 0]} outline={0} />
      <mesh ref={glow} position={[0, 2.4, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[1.4, 0.1]} />
        <meshBasicMaterial color={DONE} transparent opacity={0.3} />
      </mesh>
      {/* screen */}
      <Block size={[1.4, 0.8, 0.06]} radius={0.06} color={bg} position={[0, 1.75, 0.755]} outline={OUTLINE.small} />
      <Label mono position={[0, 1.78, 0.8]} fontSize={0.17} color={screen === 'approved' ? '#05101c' : DONE} outlineWidth={0}>
        {screen === 'swipe' ? 'Swipe card' : screen === 'processing' ? 'Processing' : 'Approved'}
      </Label>
      {screen === 'approved' && <Check position={[0.5, 1.98, 0.8]} />}
      {/* keypad */}
      {Array.from({ length: 12 }, (_, i) => {
        const col = i % 3
        const row = Math.floor(i / 3)
        const accent = i === 9 ? CORAL : i === 11 ? DONE : KEY
        return <Block key={i} size={[0.36, 0.17, 0.08]} radius={0.04} color={accent} position={[(col - 1) * 0.45, 1.08 - row * 0.24, 0.77]} outline={OUTLINE.small} />
      })}
      <Block size={[2.0, 0.12, 1.6]} radius={0.05} color={SCREEN} position={[0, 0.06, 0]} outline={OUTLINE.small} />
    </group>
  )
}

/** The card he rides: slides in, carries him up, then goes into the slot with him. */
function RideCard() {
  const ref = useRef<Group>(null)
  useZoneFrame(() => {
    const g = ref.current
    if (!g) return
    const t = progressOf('cardSwipe')
    const slide = smooth(range(t, 0, 0.12))
    g.visible = t > 0 && t < 0.6
    if (!g.visible) return
    // It starts in full view, so it grows in rather than popping up.
    g.scale.setScalar(smooth(range(t, 0, 0.04)))
    if (t < 0.16) {
      g.position.set(lerp(CARD_SWIPE.cardStartX, driver.position.x, slide), 0.08, 0)
      g.rotation.set(0, 0, 0)
    } else if (t < 0.44) {
      // Under his feet; it tilts with the ramp.
      g.position.set(driver.position.x, driver.position.y - 0.05, 0)
      g.rotation.set(0, 0, 0.12)
    } else {
      // Turns edge-on and drops into the slot with him.
      const swipe = range(t, 0.44, 0.58)
      g.position.set(CARD_SWIPE.posX, lerp(CARD_SWIPE.slotY + 0.6, CARD_SWIPE.slotY - 1.6, smooth(swipe)), 0)
      g.rotation.set(0, 0, Math.PI / 2)
      g.scale.set(1, 1, 0.72)
    }
  })
  return (
    <group ref={ref}>
      <PaymentCard />
    </group>
  )
}

export default function CardSwipeProps() {
  return (
    <group>
      <Terminal />
      <RideCard />
    </group>
  )
}
