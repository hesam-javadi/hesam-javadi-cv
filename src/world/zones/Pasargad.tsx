// Pasargad Electronic Payment: a merchant street. Shops register as he walks past (their
// POS approves and a "Registered" tag pops), the Shaparak switch sends pulses to them,
// he walks through the IPG gateway arch, presses a giant POS keypad underfoot and rides
// a payment card. No brand marks; the zone evokes MMS: merchants, terminals, the switch.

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

interface ShopSpec {
  x: number
  name: string
  awning: [string, string]
  wall: string
  door: string
}

const SHOPS: ShopSpec[] = [
  { x: 1.4, name: 'Bakery', awning: [GOLD, '#ffffff'], wall: '#fff3df', door: '#c26a3d' },
  { x: 7.9, name: 'Books', awning: [MINT, '#ffffff'], wall: '#eaf6ff', door: NAVY },
  { x: 19.0, name: 'Café', awning: ['#ff7a59', '#ffffff'], wall: '#fff0ea', door: '#6b4a32' },
  { x: 24.7, name: 'Flowers', awning: ['#e889b4', '#ffffff'], wall: '#fbeff6', door: '#3a7d5a' },
]
const SHOP_Z = -3.4
const HUB = new Vector3(13.6, 6.2, -8.5)

/** 0..1 how "registered" a shop is: rises as the character walks past its door. */
const activation = (localX: number) => clamp01((driver.position.x - (ORIGIN[0] + localX - 1.4)) / 0.6)

function Shop({ spec }: { spec: ShopSpec }) {
  const off = useRef<Group>(null)
  const on = useRef<Group>(null)
  const tag = useRef<Group>(null)
  const sign = useRef<Group>(null)
  useZoneFrame((state) => {
    const a = activation(spec.x)
    if (off.current) off.current.visible = a < 0.5
    if (on.current) on.current.visible = a >= 0.5
    if (tag.current) {
      const pop = smooth(a)
      tag.current.scale.setScalar(Math.max(0.0001, pop * (1 + Math.sin(state.clock.elapsedTime * 3) * 0.04)))
      tag.current.visible = a > 0.01
    }
    if (sign.current) sign.current.position.y = 2.4 + (a >= 0.5 ? Math.sin(state.clock.elapsedTime * 2.2) * 0.02 : 0)
  })
  return (
    <group position={[spec.x, 0, SHOP_Z]}>
      <Block size={[3.6, 2.8, 1.4]} radius={0.12} color={spec.wall} position={[0, 1.4, 0]} />
      <Block size={[3.8, 0.24, 1.55]} radius={0.06} color={NAVY} position={[0, 2.86, 0]} />
      {/* awning stripes */}
      {Array.from({ length: 6 }, (_, i) => (
        <Block
          key={i}
          size={[0.6, 0.06, 0.75]}
          radius={0.02}
          color={spec.awning[i % 2]}
          position={[-1.5 + i * 0.6, 1.98, 0.98]}
          rotation={[0.42, 0, 0]}
          outline={i === 0 || i === 5 ? OUTLINE.small : 0}
        />
      ))}
      {/* window with counter and the shop's terminal */}
      <Block size={[1.65, 1.0, 0.05]} radius={0.05} color="#cfe7f3" position={[-0.7, 1.12, 0.72]} />
      <Block size={[1.45, 0.12, 0.22]} radius={0.03} color="#ffffff" position={[-0.7, 0.8, 0.76]} outline={OUTLINE.small} />
      <group position={[-0.45, 1.0, 0.8]}>
        <Block size={[0.24, 0.32, 0.14]} radius={0.04} color={NAVY} />
        <group ref={off} position={[0, 0.06, 0.075]}>
          <Block size={[0.17, 0.1, 0.01]} radius={0.01} color="#0d1b2a" outline={0} />
        </group>
        <group ref={on} position={[0, 0.06, 0.075]} visible={false}>
          <Block size={[0.17, 0.1, 0.01]} radius={0.01} color={MINT} outline={0} />
        </group>
      </group>
      {/* door */}
      <Block size={[0.78, 1.55, 0.05]} radius={0.05} color={spec.door} position={[1.05, 0.78, 0.72]} />
      <Part color={GOLD} position={[0.8, 0.8, 0.76]} outline={0}>
        <sphereGeometry args={[0.04, 8, 6]} />
      </Part>
      {/* sign */}
      <group ref={sign} position={[0, 2.4, 0.74]}>
        <Block size={[2.0, 0.42, 0.08]} radius={0.06} color="#ffffff" />
        <Label ink position={[0, 0, 0.05]} fontSize={0.22}>
          {spec.name}
        </Label>
      </group>
      {/* merchant registered */}
      <group ref={tag} position={[0, 3.55, 0.6]} visible={false}>
        <Block size={[1.6, 0.42, 0.08]} radius={0.2} color={MINT} />
        <Label ink position={[0, 0, 0.05]} fontSize={0.19}>
          Registered
        </Label>
      </group>
    </group>
  )
}

/** The national switch: a tower that sends a pulse down a cable to every registered shop. */
function SwitchHub() {
  const ring = useRef<Group>(null)
  const pulses = useRef<(Mesh | null)[]>([])
  const curves = useMemo(
    () =>
      SHOPS.map((s) => {
        const end = new Vector3(s.x, 3.0, SHOP_Z)
        const mid = new Vector3((HUB.x + s.x) / 2, Math.max(HUB.y, 3) + 1.4, (HUB.z + SHOP_Z) / 2)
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
      const a = activation(SHOPS[i].x)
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

/** The internet payment gateway as a literal gateway he walks through. */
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
          IPG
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

function Lamp({ x }: { x: number }) {
  return (
    <group position={[x, 0, -1.9]}>
      <Part color={NAVY} position={[0, 1.3, 0]} outline={OUTLINE.small}>
        <cylinderGeometry args={[0.05, 0.07, 2.6, 8]} />
      </Part>
      <Part color={NAVY} position={[0.2, 2.6, 0]} rotation={[0, 0, Math.PI / 2]} outline={OUTLINE.small}>
        <cylinderGeometry args={[0.035, 0.035, 0.45, 6]} />
      </Part>
      <Part color="#fff3c4" position={[0.4, 2.5, 0]} outline={OUTLINE.small}>
        <sphereGeometry args={[0.16, 14, 10]} />
      </Part>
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
        {/* the street behind the sidewalk */}
        <mesh position={[13, -0.04, -3.4]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[40, 4.4]} />
          <meshBasicMaterial color="#d6e6e9" />
        </mesh>
        <Block size={[34, 0.05, 0.08]} radius={0.02} color={MINT} position={[13, 0.0, 1.22]} outline={0} />
        {SHOPS.map((s) => (
          <Shop key={s.name} spec={s} />
        ))}
        <SwitchHub />
        <GatewayArch />
        <KeypadPlatform />
        <CardPlatform />
        {[4.6, 11, 16.4, 22].map((x) => (
          <Lamp key={x} x={x} />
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
