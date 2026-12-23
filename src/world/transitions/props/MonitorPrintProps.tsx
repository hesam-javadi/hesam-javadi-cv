import { useMemo, useRef } from 'react'
import type { Group, Mesh, MeshBasicMaterial } from 'three'
import { OUTLINE } from '../../character/toon'
import { zones } from '../../conductor/timeline'
import { Block, Label, Part, progressOf, range, smooth } from '../../zones/kit'
import { MONITOR_PRINT } from '../layout'
import { useZoneFrame } from '../../zones/slot'

const CYAN = '#38d6e0'

/** A chunky CRT on a desk; its screen flashes as he dives in. */
function Crt() {
  const flash = useRef<Mesh>(null)
  const cursor = useRef<Group>(null)
  useZoneFrame((state) => {
    const t = progressOf('monitorPrint')
    if (flash.current) {
      const f = Math.sin(range(t, 0.28, 0.46) * Math.PI)
      ;(flash.current.material as MeshBasicMaterial).opacity = f
    }
    if (cursor.current) cursor.current.visible = Math.floor(state.clock.elapsedTime * 2) % 2 === 0
  })
  return (
    <group position={[MONITOR_PRINT.monitorX, MONITOR_PRINT.floorY, -0.3]}>
      <Block size={[2.2, 0.9, 1.4]} radius={0.06} color="#3a4250" position={[0, 0.45, 0]} />
      <group position={[0, 1.65, 0]}>
        <Block size={[1.9, 1.55, 1.4]} radius={0.22} color="#d9d4c7" />
        <Block size={[1.5, 1.15, 0.06]} radius={0.12} color="#0b1220" position={[0, 0.05, 0.71]} outline={OUTLINE.small} />
        <Label mono position={[-0.35, 0.25, 0.75]} fontSize={0.16} color={CYAN} outlineWidth={0} anchorX="left">
          {'> run journey'}
        </Label>
        <group ref={cursor} position={[-0.42, -0.05, 0.75]}>
          <Block size={[0.12, 0.2, 0.01]} radius={0.01} color={CYAN} outline={0} />
        </group>
        <mesh ref={flash} position={[0, 0.05, 0.76]}>
          <planeGeometry args={[1.45, 1.1]} />
          <meshBasicMaterial color="#ffffff" transparent opacity={0} />
        </mesh>
        <Block size={[0.2, 0.08, 0.04]} radius={0.02} color="#57f2a0" position={[0.6, -0.6, 0.71]} outline={0} />
      </group>
    </group>
  )
}

/** An office printer at the academy entrance. */
function Printer() {
  const sheet = useRef<Group>(null)
  useZoneFrame(() => {
    const t = progressOf('monitorPrint')
    if (!sheet.current) return
    // Out of the slot, and back into it while the page still hides the printer.
    const k = smooth(range(t, 0.42, 0.56)) * (1 - smooth(range(t, 0.72, 0.86)))
    sheet.current.position.z = 0.1 + k * 0.7
    sheet.current.visible = k > 0
  })
  return (
    <group position={[MONITOR_PRINT.printerX, MONITOR_PRINT.floorY, -1.0]}>
      <Block size={[1.5, 0.7, 1.1]} radius={0.1} color="#e9ebef" position={[0, 0.35, 0]} />
      <Block size={[1.1, 0.06, 0.5]} radius={0.02} color="#c9ced8" position={[0, 0.72, -0.2]} outline={OUTLINE.small} />
      <Block size={[0.2, 0.06, 0.04]} radius={0.02} color={CYAN} position={[0.5, 0.5, 0.56]} outline={0} />
      <group ref={sheet} position={[0, 0.5, 0.2]}>
        <Block size={[0.9, 0.02, 0.8]} radius={0.01} color="#fffefa" outline={OUTLINE.small} />
      </group>
    </group>
  )
}

/** The giant notebook page: grows up as he is printed behind it, then flips over. */
function Page() {
  const hinge = useRef<Group>(null)
  const page = useRef<Group>(null)
  const endX = zones.education.origin[0]
  const w = 2.8
  const h = 3.3
  const lines = useMemo(() => Array.from({ length: 11 }, (_, i) => -h / 2 + 0.35 + i * 0.27), [h])
  useZoneFrame(() => {
    const t = progressOf('monitorPrint')
    const g = hinge.current
    if (!g || !page.current) return
    const grow = smooth(range(t, 0.44, 0.56))
    const flip = smooth(range(t, 0.7, 0.9))
    // Once turned, it folds down into the floor the way it grew up.
    const tall = grow * (1 - smooth(range(t, 0.86, 0.98)))
    g.visible = tall > 0.01
    // Narrows over the last bit, so no long line of ink is left lying on the floor.
    page.current.scale.set(Math.max(0.001, smooth(range(tall, 0, 0.15))), Math.max(0.001, tall), 1)
    page.current.position.y = (h / 2) * tall
    g.rotation.y = -flip * Math.PI
  })
  return (
    <group ref={hinge} position={[endX - w / 2, MONITOR_PRINT.floorY, 0.65]} visible={false}>
      <group ref={page}>
        <group position={[w / 2, 0, 0]}>
          <Block size={[w, h, 0.04]} radius={0.04} color="#fffefa" />
          {lines.map((y) => (
            <mesh key={y} position={[0, y, 0.025]}>
              <planeGeometry args={[w - 0.2, 0.02]} />
              <meshBasicMaterial color="#9fb6ee" />
            </mesh>
          ))}
          <mesh position={[-w / 2 + 0.5, 0, 0.026]}>
            <planeGeometry args={[0.03, h - 0.1]} />
            <meshBasicMaterial color="#e5534b" />
          </mesh>
          {[0.9, 0, -0.9].map((y) => (
            <Part key={y} color="#e3e6ea" position={[-w / 2 + 0.22, y, 0.03]} rotation={[Math.PI / 2, 0, 0]} outline={OUTLINE.small}>
              <cylinderGeometry args={[0.08, 0.08, 0.02, 14]} />
            </Part>
          ))}
        </group>
      </group>
    </group>
  )
}

export default function MonitorPrintProps() {
  return (
    <group>
      <Crt />
      <Printer />
      <Page />
    </group>
  )
}
