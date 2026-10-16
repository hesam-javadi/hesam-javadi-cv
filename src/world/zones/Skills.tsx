// Skills: the engine room, the one dark zone. Server racks blink, a rabbit carries messages
// between them, a red cache cube floats, database drums hum and a purple gear turns. Each
// gold "?" block is a skill category: he hops under it, it bumps, and the skills pop out.

import { useMemo, useRef } from 'react'
import { Color, Matrix4, type Group, type InstancedMesh } from 'three'
import { SKILL_BLOCKS, zones } from '../conductor/timeline'
import { driver } from '../character/driver'
import { OUTLINE } from '../character/toon'
import { resume } from '../../data/resume'
import { Block, Label, Part, clamp01, smooth } from './kit'
import { useZoneFrame } from './slot'

const ORIGIN = zones.skills.origin
const CYAN = '#38d6e0'
const AMBER = '#ffb547'
const RACK = '#1b2333'
const FLOOR = '#262f41'

/** Blinking LEDs for all racks, as one instanced mesh. */
function LedField({ racks }: { racks: number[] }) {
  const ref = useRef<InstancedMesh>(null)
  const slots = useMemo(() => {
    const out: [number, number][] = []
    for (const x of racks) for (let r = 0; r < 9; r++) for (let c = 0; c < 4; c++) out.push([x - 0.6 + c * 0.4, 0.55 + r * 0.32])
    return out
  }, [racks])
  const colors = useMemo(() => [new Color(CYAN), new Color(AMBER), new Color('#2b3448'), new Color('#57f2a0')], [])
  const last = useRef(0)
  useZoneFrame((state) => {
    const mesh = ref.current
    if (!mesh) return
    if (last.current === 0) {
      const m = new Matrix4()
      slots.forEach(([x, y], i) => {
        m.makeTranslation(x, y, 0)
        mesh.setMatrixAt(i, m)
      })
      mesh.instanceMatrix.needsUpdate = true
    }
    if (state.clock.elapsedTime - last.current < 0.12) return
    last.current = state.clock.elapsedTime
    slots.forEach((_, i) => {
      const r = Math.sin(i * 12.9898 + Math.floor(state.clock.elapsedTime * 6 + i * 0.37) * 78.233) * 43758.5453
      const f = r - Math.floor(r)
      mesh.setColorAt(i, colors[f < 0.45 ? 0 : f < 0.6 ? 1 : f < 0.92 ? 2 : 3])
    })
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
  })
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, slots.length]} position={[0, 0, -2.38]}>
      <boxGeometry args={[0.16, 0.08, 0.04]} />
      <meshBasicMaterial />
    </instancedMesh>
  )
}

function Racks({ xs }: { xs: number[] }) {
  return (
    <group>
      {xs.map((x) => (
        <group key={x} position={[x, 0, -3]}>
          <Block size={[2.0, 3.4, 1.2]} radius={0.1} color={RACK} position={[0, 1.7, 0]} />
          <Block size={[1.8, 0.12, 0.05]} radius={0.02} color="#38465f" position={[0, 3.25, 0.61]} outline={0} />
        </group>
      ))}
      <LedField racks={xs} />
    </group>
  )
}

/** One "?" block per skill category: bumps when he hops under it and pops the skills out. */
function SkillBlock({ x, index }: { x: number; index: number }) {
  const block = useRef<Group>(null)
  const chips = useRef<Group>(null)
  const fresh = useRef<Group>(null)
  const used = useRef<Group>(null)
  const group = resume.skills[index]
  const shown = group.skills.slice(0, 3)
  useZoneFrame((state) => {
    const past = driver.position.x - (ORIGIN[0] + x)
    const hit = clamp01((past + 0.1) / 0.35)
    const bump = past > -0.1 && past < 0.35 ? Math.sin(hit * Math.PI) * 0.22 : 0
    if (block.current) block.current.position.y = 2.6 + bump
    if (fresh.current) fresh.current.visible = hit < 0.5
    if (used.current) used.current.visible = hit >= 0.5
    if (chips.current) {
      const pop = smooth(clamp01((past - 0.05) / 0.9))
      chips.current.visible = pop > 0.01
      chips.current.children.forEach((c, i) => {
        // The category tag floats just above the block, its skills fan out beside it.
        const spread = i === 0 ? 0 : (i - (chips.current!.children.length) / 2) * 1.15
        const lift = i === 0 ? 0.62 : 0.05
        c.position.set(spread * pop, 0.35 + pop * lift + Math.sin(state.clock.elapsedTime * 2 + i) * 0.04, i === 0 ? 0 : 0.35)
        c.scale.setScalar(Math.max(0.001, pop))
      })
    }
  })
  return (
    <group position={[x, 0, 0]}>
      <group ref={block} position={[0, 2.6, 0]}>
        <group ref={fresh}>
          <Block size={[0.62, 0.62, 0.62]} radius={0.08} color={AMBER} />
          <Label ink position={[0, 0, 0.32]} fontSize={0.42}>
            ?
          </Label>
        </group>
        <group ref={used} visible={false}>
          <Block size={[0.62, 0.62, 0.62]} radius={0.08} color="#8c6a3a" />
        </group>
      </group>
      <group ref={chips} position={[0, 2.6, 0.2]} visible={false}>
        <group>
          <Block size={[Math.max(1.4, group.category.length * 0.12), 0.36, 0.06]} radius={0.16} color={AMBER} />
          <Label ink position={[0, 0, 0.04]} fontSize={0.17}>
            {group.category}
          </Label>
        </group>
        {shown.map((sk) => (
          <group key={sk.name}>
            <Block size={[Math.max(0.9, sk.name.length * 0.13), 0.32, 0.06]} radius={0.15} color="#141b2a" />
            <Label position={[0, 0, 0.04]} fontSize={0.16} color={CYAN} outlineWidth={0}>
              {sk.name}
            </Label>
          </group>
        ))}
      </group>
    </group>
  )
}

/** A rabbit hopping between racks with a message envelope. */
function MessageRabbit() {
  const ref = useRef<Group>(null)
  const stops = useMemo(() => [2.5, 7, 11.5, 16, 20.5], [])
  useZoneFrame((state) => {
    const g = ref.current
    if (!g) return
    const t = state.clock.elapsedTime * 0.7
    const seg = Math.floor(t) % (stops.length - 1)
    const k = t - Math.floor(t)
    const a = stops[seg]
    const b = stops[seg + 1]
    g.position.x = a + (b - a) * smooth(k)
    g.position.y = Math.sin(k * Math.PI) * 0.9
    g.rotation.z = Math.sin(k * Math.PI * 2) * -0.15
  })
  return (
    <group ref={ref} position={[2.5, 0, -1.7]}>
      <Part color="#f4f5f8" position={[0, 0.28, 0]} scale={[1.2, 0.9, 0.9]} outline={OUTLINE.small}>
        <sphereGeometry args={[0.24, 16, 12]} />
      </Part>
      <Part color="#f4f5f8" position={[0.24, 0.5, 0]} outline={OUTLINE.small}>
        <sphereGeometry args={[0.15, 14, 10]} />
      </Part>
      {[0.05, -0.05].map((z) => (
        <Part key={z} color="#f4f5f8" position={[0.22, 0.78, z]} rotation={[0, 0, -0.2]} outline={OUTLINE.small}>
          <capsuleGeometry args={[0.035, 0.22, 3, 6]} />
        </Part>
      ))}
      <Part color="#ff9eb5" position={[0.36, 0.5, 0.08]} outline={0}>
        <sphereGeometry args={[0.025, 6, 6]} />
      </Part>
      {/* the message */}
      <group position={[0.05, 0.3, 0.26]} rotation={[0, 0, -0.1]}>
        <Block size={[0.3, 0.2, 0.03]} radius={0.02} color="#ffffff" />
        <Block size={[0.3, 0.02, 0.035]} radius={0.005} color={AMBER} position={[0, 0.03, 0]} rotation={[0, 0, 0.5]} outline={0} />
        <Block size={[0.3, 0.02, 0.035]} radius={0.005} color={AMBER} position={[0, 0.03, 0]} rotation={[0, 0, -0.5]} outline={0} />
      </group>
    </group>
  )
}

function CacheCube() {
  const ref = useRef<Group>(null)
  useZoneFrame((state) => {
    if (!ref.current) return
    ref.current.rotation.x = state.clock.elapsedTime * 0.5
    ref.current.rotation.y = state.clock.elapsedTime * 0.7
    ref.current.position.y = 3.6 + Math.sin(state.clock.elapsedTime) * 0.15
  })
  return (
    <group position={[22.2, 3.6, -1.8]}>
      <group ref={ref}>
        <Block size={[0.7, 0.7, 0.7]} radius={0.1} color="#e5534b" />
      </group>
      <group position={[0, -0.75, 0]}>
        <Block size={[0.95, 0.3, 0.05]} radius={0.12} color="#141b2a" />
        <Label position={[0, 0, 0.04]} fontSize={0.14} color="#ff8f88" outlineWidth={0}>
          cache
        </Label>
      </group>
    </group>
  )
}

function DatabaseDrums() {
  return (
    <group position={[6.9, 0, -1.9]}>
      {[0, 1, 2].map((i) => (
        <group key={i} position={[0, 0.3 + i * 0.52, 0]}>
          <Part color="#2d6cdf" outline={OUTLINE.small}>
            <cylinderGeometry args={[0.45, 0.45, 0.46, 22]} />
          </Part>
          <Part color={CYAN} position={[0, 0.235, 0]} outline={0}>
            <cylinderGeometry args={[0.46, 0.46, 0.02, 22]} />
          </Part>
        </group>
      ))}
      <group position={[0, 2.0, 0.3]}>
        <Block size={[0.7, 0.3, 0.05]} radius={0.12} color="#141b2a" />
        <Label position={[0, 0, 0.04]} fontSize={0.14} color={CYAN} outlineWidth={0}>
          SQL
        </Label>
      </group>
    </group>
  )
}

function Gear() {
  const ref = useRef<Group>(null)
  useZoneFrame((state) => {
    if (ref.current) ref.current.rotation.z = state.clock.elapsedTime * 0.6
  })
  return (
    <group position={[12.6, 2.6, -2.3]}>
      <group ref={ref}>
        <Part color="#7c5cff" outline={OUTLINE.prop}>
          <torusGeometry args={[0.7, 0.2, 10, 28]} />
        </Part>
        {Array.from({ length: 10 }, (_, i) => {
          const a = (i / 10) * Math.PI * 2
          return <Block key={i} size={[0.22, 0.3, 0.32]} radius={0.04} color="#7c5cff" position={[Math.cos(a) * 0.98, Math.sin(a) * 0.98, 0]} rotation={[0, 0, a]} />
        })}
      </group>
      <group position={[0, -1.35, 0.3]}>
        <Block size={[1.0, 0.3, 0.05]} radius={0.12} color="#141b2a" />
        <Label position={[0, 0, 0.04]} fontSize={0.14} color="#b9a6ff" outlineWidth={0}>
          C# / .NET
        </Label>
      </group>
    </group>
  )
}

function JobsClock() {
  const hand = useRef<Group>(null)
  useZoneFrame((state) => {
    if (hand.current) hand.current.rotation.z = -state.clock.elapsedTime * 1.2
  })
  return (
    <group position={[17.4, 2.3, -2.0]}>
      <Part color="#141b2a" rotation={[Math.PI / 2, 0, 0]} outline={OUTLINE.prop}>
        <cylinderGeometry args={[0.55, 0.55, 0.12, 28]} />
      </Part>
      <Part color={AMBER} rotation={[0, 0, 0]} outline={0}>
        <torusGeometry args={[0.5, 0.04, 6, 28]} />
      </Part>
      <group ref={hand} position={[0, 0, 0.08]}>
        <Block size={[0.05, 0.4, 0.02]} radius={0.01} color={AMBER} position={[0, 0.18, 0]} outline={0} />
      </group>
      <group position={[0, -0.85, 0.2]}>
        <Block size={[0.85, 0.3, 0.05]} radius={0.12} color="#141b2a" />
        <Label position={[0, 0, 0.04]} fontSize={0.14} color={AMBER} outlineWidth={0}>
          jobs
        </Label>
      </group>
    </group>
  )
}

export default function Skills() {
  const racks = useMemo(() => [0.6, 4.6, 9.4, 14.6, 19.4, 24.4], [])
  return (
    <group position={[ORIGIN[0], ORIGIN[1], 0]}>
      <Block size={[34, 0.4, 10]} radius={0.12} color={FLOOR} position={[12, -0.2, -3]} />
      {[-1.25, 1.25].map((z) => (
        <mesh key={z} position={[12, 0.006, z]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[34, 0.06]} />
          <meshBasicMaterial color={CYAN} />
        </mesh>
      ))}
      {Array.from({ length: 12 }, (_, i) => (
        <mesh key={i} position={[-3 + i * 3, 0.005, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.03, 2.4]} />
          <meshBasicMaterial color="#323c51" />
        </mesh>
      ))}
      <Racks xs={racks} />
      {SKILL_BLOCKS.map((x, i) => (
        <SkillBlock key={x} x={x} index={i} />
      ))}
      <MessageRabbit />
      <CacheCube />
      <DatabaseDrums />
      <Gear />
      <JobsClock />
    </group>
  )
}
