import { useMemo, useRef } from 'react'
import { Line } from '@react-three/drei'
import { Vector3, type Group } from 'three'
import { driver } from '../../character/driver'
import { OUTLINE } from '../../character/toon'
import { Block, Label, Part, lerp, progressOf, range, smooth } from '../../zones/kit'
import { CRANE_HATCH } from '../layout'
import { useZoneFrame } from '../../zones/slot'

const STEEL = '#3a4250'

/** Crane trolley above the hatch; the hook comes down, catches his collar and lowers him. */
function Crane() {
  const hook = useRef<Group>(null)
  const ropeEnd = useRef(new Vector3())
  const top = CRANE_HATCH.floorY + 5.4
  const ropeStart = useMemo(() => new Vector3(CRANE_HATCH.hatchX, top - 0.36, 0), [top])
  useZoneFrame(() => {
    const g = hook.current
    if (!g) return
    const t = progressOf('craneHatch')
    // Hook height: comes down to his collar, then follows him down the shaft.
    const descend = smooth(range(t, 0.12, 0.26))
    const collarY = driver.position.y + 1.62 * driver.scale
    let y = lerp(top - 1.2, CRANE_HATCH.floorY + 1.62 * driver.scale + 0.15, descend)
    if (t > 0.26 && t < 0.78) y = collarY + 0.12
    if (t >= 0.78) y = lerp(collarY + 0.12, top - 1.2, smooth(range(t, 0.78, 0.95)))
    g.position.set(CRANE_HATCH.hatchX, y, 0)
    ropeEnd.current.set(CRANE_HATCH.hatchX, y + 0.1, 0)
  })
  return (
    <group>
      <Block size={[3.2, 0.22, 0.28]} radius={0.05} color={STEEL} position={[CRANE_HATCH.hatchX, top, -0.2]} />
      <Block size={[0.7, 0.34, 0.5]} radius={0.06} color="#ffc93c" position={[CRANE_HATCH.hatchX, top - 0.2, 0]} />
      <Rope from={ropeStart} toRef={ropeEnd} />
      <group ref={hook}>
        <Part color="#c9ced8" rotation={[0, 0, Math.PI]} outline={OUTLINE.small}>
          <torusGeometry args={[0.14, 0.04, 6, 14, Math.PI * 1.4]} />
        </Part>
        <Block size={[0.14, 0.18, 0.14]} radius={0.03} color="#ffc93c" position={[0, 0.2, 0]} />
      </group>
    </group>
  )
}

/** A rope line whose end follows a moving point. */
function Rope({ from, toRef }: { from: Vector3; toRef: { current: Vector3 } }) {
  const pts = useMemo(() => [from.clone(), from.clone().setY(from.y - 1)], [from])
  const line = useRef<{ geometry: { setPositions: (p: number[]) => void } } | null>(null)
  useZoneFrame(() => {
    const l = line.current
    if (!l) return
    const to = toRef.current
    l.geometry.setPositions([from.x, from.y, from.z, to.x, to.y, to.z])
  })
  return <Line ref={line as never} points={pts} color="#1c1f26" lineWidth={2} />
}

/** The floor hatch in the warehouse floor, its doors swinging down into the shaft. */
function Hatch() {
  const left = useRef<Group>(null)
  const right = useRef<Group>(null)
  useZoneFrame(() => {
    const t = progressOf('craneHatch')
    const open = smooth(range(t, 0.3, 0.38)) * (1 - smooth(range(t, 0.8, 0.9)))
    if (left.current) left.current.rotation.z = -open * 1.5
    if (right.current) right.current.rotation.z = open * 1.5
  })
  const { hatchX, floorY } = CRANE_HATCH
  return (
    <group position={[hatchX, floorY, 0]}>
      <Block size={[1.9, 0.12, 1.9]} radius={0.04} color="#ffc93c" position={[0, 0.0, 0]} outline={OUTLINE.small} />
      <Block size={[1.5, 0.14, 1.5]} radius={0.04} color="#0b0f17" position={[0, 0.0, 0]} outline={0} />
      <group ref={left} position={[-0.75, 0.04, 0]}>
        <Block size={[0.75, 0.08, 1.45]} radius={0.03} color="#565f6e" position={[0.375, 0, 0]} />
      </group>
      <group ref={right} position={[0.75, 0.04, 0]}>
        <Block size={[0.75, 0.08, 1.45]} radius={0.03} color="#565f6e" position={[-0.375, 0, 0]} />
      </group>
      <group position={[0, 0.02, 1.15]}>
        <Label ink rotation={[-Math.PI / 2, 0, 0]} fontSize={0.16} color="#1c1f26">
          Service hatch
        </Label>
      </group>
    </group>
  )
}

/** The dark shaft between the warehouse and the engine room. */
function Shaft() {
  const { hatchX, floorY, belowY } = CRANE_HATCH
  const h = floorY - belowY - 0.6
  return (
    <group position={[hatchX, (floorY + belowY) / 2 - 0.2, 0]}>
      {[-1, 1].map((s) => (
        <Block key={s} size={[0.5, h, 2.4]} radius={0.06} color="#141924" position={[s * 1.2, 0, 0]} outline={0} />
      ))}
      <Block size={[2.9, h, 0.3]} radius={0.06} color="#0f141d" position={[0, 0, -1.3]} outline={0} />
      {Array.from({ length: 6 }, (_, i) => (
        <mesh key={i} position={[0, -h / 2 + 1 + i * (h / 6), -1.12]}>
          <planeGeometry args={[2.2, 0.05]} />
          <meshBasicMaterial color="#38d6e0" transparent opacity={0.35} />
        </mesh>
      ))}
    </group>
  )
}

export default function CraneHatchProps() {
  return (
    <group>
      <Crane />
      <Hatch />
      <Shaft />
    </group>
  )
}
