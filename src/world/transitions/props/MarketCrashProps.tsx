import { useRef } from 'react'
import type { Group } from 'three'
import { OUTLINE } from '../../character/toon'
import { Block, Label, Part, lerp, progressOf, range, smooth } from '../../zones/kit'
import { MARKET_CRASH } from '../layout'
import { useZoneFrame } from '../../zones/slot'

const RED = '#ea3943'
const KRAFT = '#c89b6a'

/** The red candle that drops like an elevator. */
function ElevatorCandle() {
  const ref = useRef<Group>(null)
  useZoneFrame(() => {
    const g = ref.current
    if (!g) return
    const t = progressOf('marketCrash')
    const drop = range(t, 0.12, 0.55)
    const top = lerp(1.0, MARKET_CRASH.floorY + 1.4, drop * drop * drop)
    g.position.set(MARKET_CRASH.candleX, top, 0)
  })
  return (
    <group ref={ref}>
      <Block size={[1.3, 1.6, 1.5]} radius={0.12} color={RED} position={[0, -0.8, 0]} />
      <Part color="#1c1f26" position={[0, -2.6, 0]} outline={0}>
        <cylinderGeometry args={[0.05, 0.05, 2.0, 6]} />
      </Part>
      <Part color="#ffffff" position={[0, -0.75, 0.77]} rotation={[0, 0, Math.PI]} outline={OUTLINE.small}>
        <coneGeometry args={[0.22, 0.34, 3]} />
      </Part>
    </group>
  )
}

/** The cardboard box on the conveyor: open, closed and taped, stamped, then burst. */
function CrashBox() {
  const box = useRef<Group>(null)
  const flapL = useRef<Group>(null)
  const flapR = useRef<Group>(null)
  const tape = useRef<Group>(null)
  const stamp = useRef<Group>(null)
  useZoneFrame(() => {
    const t = progressOf('marketCrash')
    const close = smooth(range(t, 0.66, 0.72))
    const ride = smooth(range(t, 0.68, 0.86))
    const burst = range(t, 0.86, 0.96)
    const { boxX, boxEndX, floorY } = MARKET_CRASH
    if (box.current) {
      box.current.position.set(lerp(boxX, boxEndX, ride), floorY + 0.58, 0)
      // A small swell as it bursts, then it shrinks down onto the belt behind him.
      const gone = smooth(range(t, 0.91, 1))
      const size = (1 + smooth(range(burst, 0, 0.4)) * 0.15) * (1 - gone)
      box.current.position.y -= gone * 0.5
      box.current.scale.setScalar(Math.max(size, 0.001))
      box.current.visible = size > 0.02
    }
    // Flaps: open, closed while riding, blown open again on the burst.
    const open = burst > 0 ? Math.min(1.3, burst * 1.6) : 1 - close
    if (flapL.current) flapL.current.rotation.z = open * 1.9
    if (flapR.current) flapR.current.rotation.z = -open * 1.9
    if (tape.current) {
      const k = smooth(range(t, 0.71, 0.75))
      tape.current.scale.set(Math.max(0.001, k), 1, 1)
      tape.current.visible = burst === 0 && k > 0
    }
    if (stamp.current) {
      const k = range(t, 0.74, 0.77)
      stamp.current.scale.setScalar(k > 0 ? 1.3 - smooth(k) * 0.3 : 0.001)
      stamp.current.visible = k > 0 && burst === 0
    }
  })
  return (
    <group ref={box}>
      <Block size={[1.4, 1.05, 1.3]} radius={0.06} color={KRAFT} />
      <Block size={[1.3, 0.05, 1.2]} radius={0.02} color="#8a6440" position={[0, 0.5, 0]} outline={0} />
      <group ref={flapL} position={[-0.7, 0.53, 0]}>
        <Block size={[0.7, 0.04, 1.25]} radius={0.02} color="#d6ad7c" position={[0.35, 0, 0]} />
      </group>
      <group ref={flapR} position={[0.7, 0.53, 0]}>
        <Block size={[0.7, 0.04, 1.25]} radius={0.02} color="#d6ad7c" position={[-0.35, 0, 0]} />
      </group>
      <group ref={tape} position={[0, 0.56, 0]}>
        <Block size={[1.45, 0.02, 0.3]} radius={0.01} color="#efe2c0" outline={0} />
      </group>
      <group ref={stamp} position={[0.1, 0.05, 0.66]} rotation={[0, 0, -0.12]}>
        <Block size={[0.95, 0.3, 0.02]} radius={0.06} color="#ff8a1f" outline={0} />
        <Label position={[0, 0, 0.02]} fontSize={0.15}>
          Shipped
        </Label>
      </group>
    </group>
  )
}

/** The short conveyor at the bottom of the shaft. */
function BottomBelt() {
  const { boxX, boxEndX, floorY } = MARKET_CRASH
  const len = boxEndX - boxX + 1.8
  return (
    <group position={[(boxX + boxEndX) / 2, floorY, 0]}>
      <Block size={[len, 0.1, 1.5]} radius={0.04} color="#20252e" position={[0, 0.02, 0]} />
      {Array.from({ length: Math.floor(len / 0.5) }, (_, i) => (
        <Part key={i} color="#c9ced8" position={[-len / 2 + 0.25 + i * 0.5, -0.06, 0]} rotation={[Math.PI / 2, 0, 0]} outline={0}>
          <cylinderGeometry args={[0.07, 0.07, 1.5, 8]} />
        </Part>
      ))}
    </group>
  )
}

export default function MarketCrashProps() {
  return (
    <group>
      <ElevatorCandle />
      <BottomBelt />
      <CrashBox />
    </group>
  )
}
