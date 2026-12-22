// Bonyan Pishtazan Parbaz: a paragliding launch ridge. Air sports, not airlines: a grassy
// launch slope, a windsock, thermals that lift him onto cloud platforms under his wing,
// pre-flight posts reading Build, Test, Deploy (the Jenkins pipeline as a launch
// checklist), a landing field with a target, and other pilots drifting far away.

import { useMemo, useRef } from 'react'
import type { Group } from 'three'
import { zones } from '../conductor/timeline'
import { driver } from '../character/driver'
import { OUTLINE } from '../character/toon'
import { world } from '../director'
import { WingRig } from '../fx/Wing'
import Backdrop from './Backdrop'
import Terrain from './Terrain'
import { Block, Cloud, Coin, Label, Part, clamp01 } from './kit'
import { useZoneFrame } from './slot'

const ORIGIN = zones.parbaz.origin
const GRASS = '#8fd18a'
const EARTH = '#6c9a5e'
const CORAL = '#ff7a59'
const TEAL = '#2bb3a3'

/** The wing above him, following his position whenever he is airborne here. */
function PilotWing() {
  const ref = useRef<Group>(null)
  useZoneFrame(() => {
    const g = ref.current
    if (!g) return
    g.position.copy(driver.position)
    g.scale.setScalar(driver.scale)
    g.rotation.y = 0.35
  })
  return (
    <group ref={ref}>
      <WingRig getOpen={() => (world.zoneId === 'parbaz' && world.transitionId === null ? world.wing : 0)} />
    </group>
  )
}

function Windsock() {
  const sock = useRef<Group>(null)
  useZoneFrame((state) => {
    const g = sock.current
    if (!g) return
    // Points downwind; the wind follows the reader's walking direction.
    const target = world.dir > 0 ? 0 : Math.PI
    g.rotation.y += (target - g.rotation.y) * 0.05
    g.rotation.z = Math.sin(state.clock.elapsedTime * 4) * 0.06 - 0.08
  })
  return (
    <group position={[1.6, -0.1, -1.0]}>
      <Part color="#e9eef3" position={[0, 1.2, 0]} outline={OUTLINE.small}>
        <cylinderGeometry args={[0.045, 0.06, 2.4, 8]} />
      </Part>
      <group ref={sock} position={[0, 2.25, 0]}>
        {[0, 1, 2, 3].map((i) => (
          <Part
            key={i}
            color={i % 2 ? '#ffffff' : CORAL}
            position={[0.18 + i * 0.26, -i * 0.025, 0]}
            rotation={[0, 0, Math.PI / 2]}
            outline={OUTLINE.small}
          >
            <cylinderGeometry args={[0.15 - i * 0.022, 0.17 - i * 0.022, 0.26, 14, 1, true]} />
          </Part>
        ))}
      </group>
    </group>
  )
}

/** Build, Test, Deploy: launch-checklist posts that tick as he passes. */
function ChecklistPost({ x, label }: { x: number; label: string }) {
  const tick = useRef<Group>(null)
  const box = useRef<Group>(null)
  useZoneFrame(() => {
    const done = clamp01((driver.position.x - (ORIGIN[0] + x - 0.6)) / 0.4)
    if (tick.current) {
      tick.current.scale.setScalar(Math.max(0.0001, done))
      tick.current.visible = done > 0.01
    }
    if (box.current) box.current.rotation.z = done > 0.5 ? Math.sin(done * Math.PI) * 0.1 : 0
  })
  const y = x < 6 ? -0.067 * x : -0.4
  return (
    <group position={[x, y, -1.15]}>
      <Part color="#8a6a4a" position={[0, 0.5, 0]} outline={OUTLINE.small}>
        <cylinderGeometry args={[0.05, 0.05, 1.0, 6]} />
      </Part>
      <group ref={box} position={[0, 1.12, 0.05]}>
        <Block size={[1.15, 0.42, 0.07]} radius={0.06} color="#ffffff" />
        <Label ink position={[-0.12, 0, 0.05]} fontSize={0.18}>
          {label}
        </Label>
        <Block size={[0.22, 0.22, 0.04]} radius={0.04} color="#eef2f6" position={[0.4, 0, 0.04]} outline={OUTLINE.small} />
        <group ref={tick} position={[0.4, 0, 0.08]} visible={false}>
          <Block size={[0.05, 0.11, 0.02]} radius={0.02} color={TEAL} position={[-0.035, -0.02, 0]} rotation={[0, 0, 0.8]} outline={0} />
          <Block size={[0.05, 0.2, 0.02]} radius={0.02} color={TEAL} position={[0.04, 0.02, 0]} rotation={[0, 0, -0.6]} outline={0} />
        </group>
      </group>
    </group>
  )
}

/** A thermal: translucent rings rising in a column. */
function Thermal({ x, from, to }: { x: number; from: number; to: number }) {
  const rings = useRef<Group>(null)
  useZoneFrame((state) => {
    if (!rings.current) return
    rings.current.children.forEach((c, i) => {
      const t = (state.clock.elapsedTime * 0.35 + i / 6) % 1
      c.position.y = from + (to - from) * t
      const s = 0.6 + Math.sin(t * Math.PI) * 0.5
      c.scale.set(s, s, s)
      c.rotation.y = t * 4
    })
  })
  return (
    <group position={[x, 0, -0.2]}>
      <group ref={rings}>
        {Array.from({ length: 6 }, (_, i) => (
          <mesh key={i} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.7, 0.035, 6, 28]} />
            <meshBasicMaterial color={i % 2 ? '#ffffff' : '#ffe6a3'} transparent opacity={0.75} />
          </mesh>
        ))}
      </group>
    </group>
  )
}

/** Fluffy cloud platform; the top sits at the walking height. */
function CloudPlatform({ x0, x1, y }: { x0: number; x1: number; y: number }) {
  const puffs = useMemo(() => {
    const n = Math.round((x1 - x0) / 0.55) + 1
    return Array.from({ length: n }, (_, i) => ({ x: x0 + (i / (n - 1)) * (x1 - x0), r: 0.5 + ((i * 7) % 3) * 0.08 }))
  }, [x0, x1])
  return (
    <group>
      {puffs.map((p, i) => (
        <Part key={i} color="#ffffff" position={[p.x, y - p.r + 0.12, (i % 2) * 0.25 - 0.1]} outline={OUTLINE.prop}>
          <sphereGeometry args={[p.r, 18, 14]} />
        </Part>
      ))}
    </group>
  )
}

/** Shows the variometer climb rate above him while a thermal lifts him. */
function VarioReadout() {
  const ref = useRef<Group>(null)
  useZoneFrame(() => {
    const g = ref.current
    if (!g) return
    const climbing = world.zoneId === 'parbaz' && world.wing > 0.2 && driver.position.y > ORIGIN[1] + 0.3 && world.local < 0.6
    g.visible = climbing
    if (!climbing) return
    g.position.set(driver.position.x + 0.9, driver.position.y + 2.3, 0.4)
  })
  return (
    <group ref={ref} visible={false}>
      <Block size={[1.05, 0.34, 0.06]} radius={0.12} color="#1f2a36" />
      <Label mono position={[0, 0, 0.05]} fontSize={0.16} color="#3fd0a6" outlineWidth={0}>
        +2.4 m/s
      </Label>
    </group>
  )
}

function Mountains() {
  const peaks = useMemo(
    () => [
      { x: -4, h: 7, r: 5, z: -20, c: '#a9c4d9' },
      { x: 5, h: 9, r: 6, z: -24, c: '#b7cfe2' },
      { x: 14, h: 6.5, r: 4.5, z: -18, c: '#9fbcd3' },
      { x: 23, h: 8.5, r: 5.5, z: -23, c: '#b2cbe0' },
      { x: 31, h: 6, r: 4.5, z: -19, c: '#a4c0d6' },
    ],
    [],
  )
  return (
    <group position={[0, -5, 0]}>
      {peaks.map((p, i) => (
        <group key={i} position={[p.x, 0, p.z]}>
          <mesh position={[0, p.h / 2, 0]}>
            <coneGeometry args={[p.r, p.h, 6]} />
            <meshBasicMaterial color={p.c} />
          </mesh>
          <mesh position={[0, p.h * 0.83, 0.01]}>
            {/* A touch wider than the peak, or the two surfaces flicker through each other. */}
            <coneGeometry args={[p.r * 0.36, p.h * 0.34, 6]} />
            <meshBasicMaterial color="#f4f8fc" />
          </mesh>
        </group>
      ))}
    </group>
  )
}

/** Other pilots soaring far away. */
function DistantPilots() {
  const ref = useRef<Group>(null)
  useZoneFrame((state) => {
    if (!ref.current) return
    ref.current.children.forEach((c, i) => {
      const t = state.clock.elapsedTime * 0.12 + i * 2
      c.position.x = c.userData.x + Math.sin(t) * 2.5
      c.position.y = c.userData.y + Math.sin(t * 1.7) * 0.4
    })
  })
  const pilots = useMemo(
    () => [
      { x: 4, y: 6.5, z: -9, c: TEAL, s: 0.35 },
      { x: 15, y: 7.5, z: -12, c: '#ffc93c', s: 0.3 },
      { x: 24, y: 6, z: -10, c: CORAL, s: 0.32 },
    ],
    [],
  )
  return (
    <group ref={ref}>
      {pilots.map((p, i) => (
        <group key={i} position={[p.x, p.y, p.z]} userData={{ x: p.x, y: p.y }} scale={p.s}>
          <Part color={p.c} outline={OUTLINE.small}>
            <torusGeometry args={[1.6, 0.22, 6, 20, 2.1]} />
          </Part>
          <Part color="#1f2a36" position={[0, -1.6, 0]} outline={0}>
            <capsuleGeometry args={[0.18, 0.3, 3, 6]} />
          </Part>
        </group>
      ))}
    </group>
  )
}

function LandingTarget() {
  return (
    <group position={[21, 0.5, 0]} rotation={[-Math.PI / 2, 0, 0.08]}>
      {[1.1, 0.8, 0.5, 0.2].map((r, i) => (
        <mesh key={r} position={[0, 0, i * 0.004]}>
          <circleGeometry args={[r, 32]} />
          <meshBasicMaterial color={i % 2 ? '#ffffff' : CORAL} />
        </mesh>
      ))}
    </group>
  )
}

export default function Parbaz() {
  const ridge = useMemo<[number, number][]>(
    () => [
      [-2.5, 0.08],
      [0, 0],
      [6, -0.4],
      [6.7, -0.55],
      [7.1, -1.4],
    ],
    [],
  )
  const field = useMemo<[number, number][]>(
    () => [
      [18.6, 0.2],
      [19.4, 0.6],
      [22.5, 0.32],
      [24.5, 0.2],
    ],
    [],
  )
  return (
    <group>
      <PilotWing />
      <VarioReadout />
      <group position={[ORIGIN[0], ORIGIN[1], 0]}>
        <Terrain points={ridge} top={GRASS} face={EARTH} bottom={-7} />
        <Terrain points={field} top={GRASS} face={EARTH} bottom={-7} />
        <CloudPlatform x0={8} x1={11} y={1.6} />
        <CloudPlatform x0={13} x1={15} y={3.2} />
        <Thermal x={7.2} from={-5} to={1.6} />
        <Thermal x={12.1} from={0} to={3.4} />
        <Windsock />
        <ChecklistPost x={0.7} label="Build" />
        <ChecklistPost x={2.8} label="Test" />
        <ChecklistPost x={4.9} label="Deploy" />
        <LandingTarget />
        <Backdrop zone="parbaz" mist={[1.4, 4.4]}>
          <Mountains />
        </Backdrop>
        <DistantPilots />
        <Cloud position={[3, 5.5, -7]} scale={1.3} />
        <Cloud position={[17, 6.4, -8]} scale={1.6} />
        <Cloud position={[27, 4.6, -6]} scale={1.1} />
        <Coin x={9.5} y={2.4} />
        <Coin x={14} y={4.0} />
        <Coin x={20.4} y={1.3} />
        <Coin x={21.8} y={1.2} />
      </group>
    </group>
  )
}
