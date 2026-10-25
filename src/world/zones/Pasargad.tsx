// Pasargad Electronic Payment: the back office of MMS, the Merchant Management System.
// He walks past the system's onboarding screens, one per step of a merchant's registration
// (request, identity check, Shaparak, terminal); each step turns green as he passes. The
// Shaparak switch sends pulses to them, server racks hum in between, he walks through the
// API gateway arch, presses a giant POS keypad underfoot and rides a payment card. The
// merchants are the system's records on screen, never shops he works in. No brand marks.

import { useMemo, useRef } from 'react'
import { QuadraticBezierLine } from '@react-three/drei'
import { Vector3, type Group, type Mesh } from 'three'
import { zones } from '../conductor/timeline'
import { driver } from '../character/driver'
import { OUTLINE } from '../character/toon'
import Ground from './Ground'
import { Block, Coin, Float, Label, Part, clamp01, smooth } from './kit'
import { PaymentCard } from '../transitions/props/CardSwipeProps'
import { useZoneFrame } from './slot'

const NAVY = '#15324f'
const MINT = '#3fd0a6'
const GOLD = '#f2c14e'
const ORIGIN = zones.pasargad.origin

interface StepSpec {
  x: number
  /** The workflow step this screen shows. */
  title: string
  /** The record it is working on. */
  detail: string
  /** The status it reaches once he passes. */
  done: string
}

const STEPS: StepSpec[] = [
  { x: 1.4, title: 'New merchant', detail: 'Request #1042', done: 'Received' },
  { x: 7.9, title: 'Identity check', detail: 'Shahkar + Sayah', done: 'Verified' },
  { x: 19.0, title: 'Registration', detail: 'Sent to Shaparak', done: 'Approved' },
  { x: 24.7, title: 'POS terminal', detail: 'Terminal 1042', done: 'Active' },
]
const SCREEN_Z = -3.4
const HUB = new Vector3(13.6, 6.2, -8.5)

/** 0..1 how far a workflow step has gone: rises as the character walks past its screen. */
const activation = (localX: number) => clamp01((driver.position.x - (ORIGIN[0] + localX - 1.4)) / 0.6)

/** One onboarding step on a big MMS screen: pending until he walks past, then done. */
function WorkflowScreen({ spec }: { spec: StepSpec }) {
  const pending = useRef<Group>(null)
  const done = useRef<Group>(null)
  const tick = useRef<Group>(null)
  const spinner = useRef<Group>(null)
  useZoneFrame((state) => {
    const a = activation(spec.x)
    const t = state.clock.elapsedTime
    if (pending.current) pending.current.visible = a < 0.5
    if (done.current) done.current.visible = a >= 0.5
    if (spinner.current) spinner.current.rotation.z = -t * 3
    if (tick.current) {
      const pop = smooth(a)
      tick.current.scale.setScalar(Math.max(0.0001, pop * (1 + Math.sin(t * 3) * 0.04)))
      tick.current.visible = a > 0.01
    }
  })
  return (
    <group position={[spec.x, 0, SCREEN_Z]}>
      {/* stand */}
      <Part color={NAVY} position={[0, 0.5, 0]} outline={OUTLINE.small}>
        <cylinderGeometry args={[0.09, 0.12, 1.0, 10]} />
      </Part>
      <Block size={[1.4, 0.12, 0.7]} radius={0.05} color={NAVY} position={[0, 0.06, 0]} />
      {/* bezel, screen and the app's title bar */}
      <Block size={[3.5, 2.2, 0.22]} radius={0.12} color={NAVY} position={[0, 1.95, 0]} />
      <Block size={[3.2, 1.9, 0.04]} radius={0.06} color="#0d1b2a" position={[0, 1.95, 0.12]} outline={0} />
      <Block size={[3.2, 0.36, 0.05]} radius={0.04} color="#1c3b5a" position={[0, 2.72, 0.13]} outline={0} />
      <Label mono position={[-1.2, 2.72, 0.17]} fontSize={0.15} color={MINT} outlineWidth={0} anchorX="left">
        MMS
      </Label>
      <Label position={[0, 2.25, 0.17]} fontSize={0.3} color="#ffffff" outlineWidth={0}>
        {spec.title}
      </Label>
      <Label mono position={[0, 1.88, 0.17]} fontSize={0.17} color="#8fb3c9" outlineWidth={0}>
        {spec.detail}
      </Label>
      {/* status chip: pending with a spinner, then done */}
      <group ref={pending} position={[0, 1.38, 0.15]}>
        <Block size={[1.7, 0.4, 0.04]} radius={0.18} color="#2a3f55" outline={0} />
        <group ref={spinner} position={[-0.55, 0, 0.03]}>
          <Block size={[0.2, 0.05, 0.02]} radius={0.02} color={GOLD} position={[0.06, 0, 0]} outline={0} />
          <Block size={[0.05, 0.2, 0.02]} radius={0.02} color={GOLD} position={[0, 0.06, 0]} outline={0} />
        </group>
        <Label mono position={[0.15, 0, 0.04]} fontSize={0.16} color={GOLD} outlineWidth={0}>
          Pending
        </Label>
      </group>
      <group ref={done} position={[0, 1.38, 0.15]} visible={false}>
        <Block size={[1.7, 0.4, 0.04]} radius={0.18} color={MINT} outline={0} />
        <Label mono position={[0, 0, 0.04]} fontSize={0.17} color={NAVY} outlineWidth={0}>
          {spec.done}
        </Label>
      </group>
      {/* the step's check pops up over the screen */}
      <group ref={tick} position={[1.55, 3.15, 0.3]} visible={false}>
        <Part color={MINT} rotation={[Math.PI / 2, 0, 0]} outline={OUTLINE.small}>
          <cylinderGeometry args={[0.34, 0.34, 0.1, 24]} />
        </Part>
        <Block size={[0.09, 0.2, 0.04]} radius={0.02} color="#ffffff" position={[-0.07, -0.03, 0.07]} rotation={[0, 0, 0.8]} outline={0} />
        <Block size={[0.09, 0.36, 0.04]} radius={0.02} color="#ffffff" position={[0.07, 0.03, 0.07]} rotation={[0, 0, -0.6]} outline={0} />
      </group>
    </group>
  )
}

/** The national switch: a tower that sends a pulse down a cable to every finished step. */
function SwitchHub() {
  const ring = useRef<Group>(null)
  const pulses = useRef<(Mesh | null)[]>([])
  const curves = useMemo(
    () =>
      STEPS.map((s) => {
        const end = new Vector3(s.x, 3.05, SCREEN_Z)
        const mid = new Vector3((HUB.x + s.x) / 2, Math.max(HUB.y, 3) + 1.4, (HUB.z + SCREEN_Z) / 2)
        return { start: HUB.clone(), mid, end }
      }),
    [],
  )
  const tmp = useMemo(() => new Vector3(), [])
  useZoneFrame((state) => {
    const t = state.clock.elapsedTime
    if (ring.current) ring.current.rotation.y = t * 0.8
    curves.forEach((c, i) => {
      const m = pulses.current[i]
      if (!m) return
      const a = activation(STEPS[i].x)
      m.visible = a >= 0.5
      if (!m.visible) return
      const k = (t * 0.6 + i * 0.27) % 1
      const u = 1 - k
      tmp.set(0, 0, 0).addScaledVector(c.start, u * u).addScaledVector(c.mid, 2 * u * k).addScaledVector(c.end, k * k)
      m.position.copy(tmp)
    })
  })
  return (
    <group>
      <group position={[HUB.x, 0, HUB.z]}>
        <Block size={[1.8, 0.7, 1.8]} radius={0.12} color={NAVY} position={[0, 0.35, 0]} />
        <Part color="#e9eef3" position={[0, 3.2, 0]} outline={OUTLINE.prop}>
          <cylinderGeometry args={[0.22, 0.32, 5.2, 12]} />
        </Part>
        <Part color={MINT} position={[0, HUB.y, 0]} outline={OUTLINE.prop}>
          <sphereGeometry args={[0.55, 24, 16]} />
        </Part>
        <group ref={ring} position={[0, HUB.y, 0]}>
          <Part color={NAVY} rotation={[Math.PI / 2.4, 0, 0]} outline={OUTLINE.small}>
            <torusGeometry args={[0.9, 0.05, 8, 40]} />
          </Part>
          <Part color={NAVY} rotation={[-Math.PI / 2.4, 0, 0]} outline={OUTLINE.small}>
            <torusGeometry args={[0.9, 0.05, 8, 40]} />
          </Part>
        </group>
        <group position={[0, 1.35, 0.95]}>
          <Block size={[2.1, 0.46, 0.08]} radius={0.06} color="#ffffff" />
          <Label ink position={[0, 0, 0.05]} fontSize={0.22}>
            Shaparak
          </Label>
        </group>
      </group>
      {curves.map((c, i) => (
        <QuadraticBezierLine key={i} start={c.start} mid={c.mid} end={c.end} color={NAVY} lineWidth={2} />
      ))}
      {curves.map((_, i) => (
        <mesh key={i} ref={(m) => void (pulses.current[i] = m)} visible={false}>
          <sphereGeometry args={[0.12, 12, 10]} />
          <meshBasicMaterial color={MINT} />
        </mesh>
      ))}
    </group>
  )
}

/** The system's API as a literal gateway he walks through. */
function GatewayArch() {
  const glow = useRef<Group>(null)
  const archX = 13.6
  useZoneFrame((state) => {
    if (!glow.current) return
    // The inner ring swells while he passes through.
    const near = clamp01(1 - Math.abs(driver.position.x - (ORIGIN[0] + archX)) / 1.6)
    glow.current.scale.setScalar(1 + near * 0.08 + Math.sin(state.clock.elapsedTime * 3) * 0.01)
  })
  return (
    <group position={[archX, 0, -0.2]}>
      <Part color={NAVY} outline={OUTLINE.prop}>
        <torusGeometry args={[1.75, 0.16, 12, 40, Math.PI]} />
      </Part>
      <group ref={glow}>
        <Part color={MINT} outline={0}>
          <torusGeometry args={[1.55, 0.06, 8, 40, Math.PI]} />
        </Part>
      </group>
      {[1, -1].map((s) => (
        <Block key={s} size={[0.5, 0.18, 0.5]} radius={0.06} color={NAVY} position={[s * 1.75, 0.09, 0]} />
      ))}
      <group position={[0, 2.15, 0]}>
        <Block size={[0.9, 0.42, 0.1]} radius={0.18} color="#ffffff" />
        <Label ink position={[0, 0, 0.06]} fontSize={0.24}>
          API
        </Label>
      </group>
    </group>
  )
}

/** A giant terminal used as a platform; the key under his feet presses down. */
function KeypadPlatform() {
  const keys = useRef<(Group | null)[]>([])
  const cx = 8.0
  const layout = useMemo(
    () =>
      Array.from({ length: 12 }, (_, i) => ({
        x: ((i % 4) - 1.5) * 0.78,
        z: (Math.floor(i / 4) - 1) * 0.55,
        color: i === 3 ? '#ea3943' : i === 11 ? MINT : '#e9eef3',
      })),
    [],
  )
  useZoneFrame(() => {
    const standing = Math.abs(driver.position.y - 1.1) < 0.06
    layout.forEach((k, i) => {
      const g = keys.current[i]
      if (!g) return
      const wx = ORIGIN[0] + cx + k.x
      const pressed = standing && Math.abs(driver.position.x - wx) < 0.39 && Math.abs(k.z) < 0.3
      g.position.y = pressed ? 1.085 : 1.13
    })
  })
  return (
    <group position={[cx, 0, 0]}>
      <Block size={[3.6, 1.1, 2.2]} radius={0.16} color={NAVY} position={[0, 0.55, 0]} />
      {layout.map((k, i) => (
        <group key={i} ref={(g) => void (keys.current[i] = g)} position={[k.x, 1.13, k.z]}>
          <Block size={[0.62, 0.09, 0.42]} radius={0.04} color={k.color} outline={OUTLINE.small} />
        </group>
      ))}
      <group position={[1.0, 1.45, -1.05]} rotation={[-0.4, 0, 0]}>
        <Block size={[1.5, 0.66, 0.12]} radius={0.08} color={NAVY} />
        <Block size={[1.3, 0.48, 0.02]} radius={0.05} color="#0d1b2a" position={[0, 0, 0.07]} outline={0} />
        <Label mono position={[0, 0.07, 0.09]} fontSize={0.11} color={MINT} outlineWidth={0}>
          Merchant active
        </Label>
        <Label mono position={[0, -0.1, 0.09]} fontSize={0.08} color="#8fb3c9" outlineWidth={0}>
          Terminal 1042
        </Label>
      </group>
    </group>
  )
}

function CardPlatform() {
  const ref = useRef<Group>(null)
  useZoneFrame((state) => {
    if (!ref.current) return
    ref.current.rotation.z = Math.sin(state.clock.elapsedTime * 1.4) * 0.025
  })
  return (
    <group position={[19.3, 1.36, 0]}>
      <group ref={ref} scale={[1.85, 1, 1.75]}>
        <PaymentCard color="#d9f5ec" />
      </group>
    </group>
  )
}

/** A server rack humming between the screens, its lights blinking out of step. */
function ServerRack({ x }: { x: number }) {
  const leds = useRef<Group>(null)
  useZoneFrame((state) => {
    leds.current?.children.forEach((c, i) => {
      c.visible = Math.sin(state.clock.elapsedTime * (2.1 + (i % 3) * 0.9) + x + i * 1.7) > -0.3
    })
  })
  return (
    <group position={[x, 0, -1.9]}>
      <Block size={[0.9, 2.3, 0.7]} radius={0.08} color={NAVY} position={[0, 1.15, 0]} />
      {[0, 1, 2, 3, 4].map((i) => (
        <Block key={i} size={[0.72, 0.3, 0.04]} radius={0.03} color="#1c3b5a" position={[0, 0.45 + i * 0.4, 0.35]} outline={0} />
      ))}
      <group ref={leds}>
        {[0, 1, 2, 3, 4].flatMap((i) => [
          <Block key={`a${i}`} size={[0.07, 0.07, 0.02]} radius={0.02} color={MINT} position={[0.22, 0.45 + i * 0.4, 0.38]} outline={0} />,
          <Block key={`b${i}`} size={[0.07, 0.07, 0.02]} radius={0.02} color={i % 2 ? GOLD : MINT} position={[0.08, 0.45 + i * 0.4, 0.38]} outline={0} />,
        ])}
      </group>
    </group>
  )
}

function Skyline() {
  const blocks = useMemo(
    () =>
      Array.from({ length: 14 }, (_, i) => ({
        x: -6 + i * 2.6 + ((i * 37) % 7) * 0.2,
        h: 3 + ((i * 53) % 9) * 0.7,
        w: 1.6 + ((i * 29) % 5) * 0.25,
        c: i % 3 === 0 ? '#c3d9e2' : i % 3 === 1 ? '#b5cfdb' : '#cfe3ea',
      })),
    [],
  )
  return (
    <group position={[0, 0, -22]}>
      {blocks.map((b, i) => (
        <mesh key={i} position={[b.x, b.h / 2, 0]}>
          <boxGeometry args={[b.w, b.h, 0.5]} />
          <meshBasicMaterial color={b.c} />
        </mesh>
      ))}
    </group>
  )
}

export default function Pasargad() {
  const zone = zones.pasargad
  const groundOnly = useMemo(() => (y: number) => y < 0.01, [])
  return (
    <group>
      <Ground zone={zone} top="#eef6f3" side={NAVY} filter={groundOnly} />
      <group position={[ORIGIN[0], ORIGIN[1], 0]}>
        {/* the floor behind the walkway */}
        <mesh position={[13, -0.04, -3.4]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[40, 4.4]} />
          <meshBasicMaterial color="#d6e6e9" />
        </mesh>
        <Block size={[34, 0.05, 0.08]} radius={0.02} color={MINT} position={[13, 0.0, 1.22]} outline={0} />
        {STEPS.map((s) => (
          <WorkflowScreen key={s.title} spec={s} />
        ))}
        <SwitchHub />
        <GatewayArch />
        <KeypadPlatform />
        <CardPlatform />
        {[4.6, 11, 16.4, 22].map((x) => (
          <ServerRack key={x} x={x} />
        ))}
        <Skyline />
        <Float position={[4.2, 3.6, -5]} speed={0.6} amount={0.2}>
          <group rotation={[0.4, 0.3, -0.3]} scale={0.5}>
            <PaymentCard color={GOLD} />
          </group>
        </Float>
        <Float position={[22.5, 4.2, -6]} speed={0.5} amount={0.25}>
          <group rotation={[0.6, -0.4, 0.2]} scale={0.6}>
            <PaymentCard color="#ff7a59" />
          </group>
        </Float>
        {[3, 6.0, 8.0, 12.4, 15, 17.2, 19.3, 23.5].map((x, i) => (
          <Coin key={x} x={x} y={i === 1 ? 2.0 : i === 2 ? 1.9 : i === 5 ? 2.4 : i === 6 ? 2.25 : 0.8} />
        ))}
      </group>
    </group>
  )
}
