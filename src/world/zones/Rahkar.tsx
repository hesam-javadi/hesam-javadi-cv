// Rahkar Mofid Pardaz: a cheerful warehouse. Three marketplace doors (the integrations),
// a crane hook labelled "webhook" carrying parcels between them, conveyor-belt platforms,
// a spreadsheet-cell floor (the Google Sheets price script) and the Windows management app.

import { useRef } from 'react'
import { Line } from '@react-three/drei'
import { Vector3, type Group } from 'three'
import { zones } from '../conductor/timeline'
import { OUTLINE } from '../character/toon'
import { Block, Coin, Label, Part } from './kit'
import { useZoneFrame } from './slot'

const ORIGIN = zones.rahkar.origin
const KRAFT = '#c89b6a'
const ORANGE = '#ff8a1f'
const SHEET = '#1e8e5a'
const CONCRETE = '#ddd6cc'
const STEEL = '#3a4250'

function Parcel({ size = 0.5, color = KRAFT }: { size?: number; color?: string }) {
  return (
    <group>
      <Block size={[size, size * 0.8, size * 0.9]} radius={size * 0.08} color={color} />
      <Block size={[size * 0.18, size * 0.81, size * 0.91]} radius={0.01} color="#e9d6a8" outline={0} />
    </group>
  )
}

/** A conveyor platform whose top sits at y; parcels ride along it. */
function Conveyor({ x0, x1, y }: { x0: number; x1: number; y: number }) {
  const parcels = useRef<Group>(null)
  const len = x1 - x0 + 0.5
  const cx = (x0 + x1) / 2
  useZoneFrame((state) => {
    if (!parcels.current) return
    parcels.current.children.forEach((c, i) => {
      const t = ((state.clock.elapsedTime * 0.25 + i / 3) % 1) * len - len / 2
      c.position.x = t
    })
  })
  return (
    <group position={[cx, 0, 0]}>
      <Block size={[len, 0.32, 1.7]} radius={0.12} color={STEEL} position={[0, y - 0.16, 0]} />
      <Block size={[len - 0.1, 0.04, 1.5]} radius={0.02} color="#20252e" position={[0, y + 0.0, 0]} outline={0} />
      {/* rollers at the ends */}
      {[-1, 1].map((s) => (
        <Part key={s} color="#c9ced8" position={[s * (len / 2), y - 0.16, 0]} rotation={[Math.PI / 2, 0, 0]} outline={OUTLINE.small}>
          <cylinderGeometry args={[0.18, 0.18, 1.72, 14]} />
        </Part>
      ))}
      {/* legs */}
      {[-len / 2 + 0.3, len / 2 - 0.3].map((lx) =>
        [-0.6, 0.6].map((lz) => (
          <Block key={`${lx}${lz}`} size={[0.12, y - 0.3, 0.12]} radius={0.03} color={STEEL} position={[lx, (y - 0.3) / 2, lz]} />
        )),
      )}
      <group ref={parcels} position={[0, y + 0.2, -0.45]}>
        {[0, 1, 2].map((i) => (
          <group key={i}>
            <Parcel size={0.42} />
          </group>
        ))}
      </group>
    </group>
  )
}

const DOORS = [
  { x: 3.6, name: 'SafirKala', color: '#ff7a59' },
  { x: 12.2, name: 'Pakhsh', color: '#2d9bf0' },
  { x: 20.8, name: 'DigiKala', color: '#e5534b' },
]

function RollerDoor({ x, name, color }: { x: number; name: string; color: string }) {
  return (
    <group position={[x, 0, -4.2]}>
      <Block size={[3.4, 3.4, 0.4]} radius={0.1} color={color} position={[0, 1.7, 0]} />
      <Block size={[2.7, 2.6, 0.1]} radius={0.04} color="#e7e9ee" position={[0, 1.3, 0.21]} outline={OUTLINE.small} />
      {Array.from({ length: 8 }, (_, i) => (
        <mesh key={i} position={[0, 0.2 + i * 0.32, 0.27]}>
          <planeGeometry args={[2.6, 0.03]} />
          <meshBasicMaterial color="#b9bfca" />
        </mesh>
      ))}
      <group position={[0, 3.05, 0.25]}>
        <Block size={[2.2, 0.42, 0.06]} radius={0.12} color="#ffffff" />
        <Label ink position={[0, 0, 0.04]} fontSize={0.2}>
          {name}
        </Label>
      </group>
    </group>
  )
}

function PalletRack({ x }: { x: number }) {
  return (
    <group position={[x, 0, -2.6]}>
      {[-1.1, 1.1].map((s) => (
        <Block key={s} size={[0.12, 3.2, 0.12]} radius={0.03} color={ORANGE} position={[s, 1.6, 0]} />
      ))}
      {[0.9, 2.0, 3.1].map((y) => (
        <Block key={y} size={[2.4, 0.1, 0.9]} radius={0.03} color="#2b5aa8" position={[0, y, 0]} />
      ))}
      <group position={[-0.5, 1.22, 0]}>
        <Parcel size={0.55} />
      </group>
      <group position={[0.45, 1.18, 0.05]}>
        <Parcel size={0.45} color="#d8b07e" />
      </group>
      <group position={[0, 2.32, 0]}>
        <Parcel size={0.6} />
      </group>
    </group>
  )
}

/** A crane trolley on a ceiling rail; its hook ("webhook") carries a parcel between doors. */
function Webhook() {
  const trolley = useRef<Group>(null)
  const parcel = useRef<Group>(null)
  useZoneFrame((state) => {
    const t = state.clock.elapsedTime * 0.18
    const k = (Math.sin(t) + 1) / 2
    if (trolley.current) trolley.current.position.x = 3.6 + k * 17.2
    if (parcel.current) parcel.current.rotation.z = Math.cos(t) * 0.12
  })
  return (
    <group>
      <Block size={[26, 0.18, 0.24]} radius={0.05} color={STEEL} position={[12.2, 5.4, -2.2]} />
      <group ref={trolley} position={[3.6, 5.4, -2.2]}>
        <Block size={[0.7, 0.32, 0.5]} radius={0.06} color="#ffc93c" position={[0, -0.12, 0]} />
        <group position={[0, -0.28, 0]}>
          <Line points={[new Vector3(0, 0, 0), new Vector3(0, -1.4, 0)]} color="#1c1f26" lineWidth={2} />
          <group ref={parcel} position={[0, -1.4, 0]}>
            <Part color="#c9ced8" position={[0, -0.05, 0]} rotation={[0, 0, Math.PI]} outline={OUTLINE.small}>
              <torusGeometry args={[0.12, 0.035, 6, 14, Math.PI * 1.4]} />
            </Part>
            <group position={[0, -0.45, 0]}>
              <Parcel size={0.55} />
            </group>
          </group>
        </group>
        <group position={[0, 0.32, 0.26]}>
          <Block size={[1.15, 0.32, 0.05]} radius={0.1} color="#ffffff" />
          <Label ink mono position={[0, 0, 0.04]} fontSize={0.14}>
            webhook
          </Label>
        </group>
      </group>
    </group>
  )
}

/** The Google Sheets script, as a floor of spreadsheet cells. */
function SheetFloor({ x0, x1 }: { x0: number; x1: number }) {
  const w = x1 - x0 + 0.6
  return (
    <group position={[(x0 + x1) / 2, 0.006, 0]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[w, 2.4]} />
        <meshBasicMaterial color="#ffffff" />
      </mesh>
      {Array.from({ length: Math.round(w / 0.6) + 1 }, (_, i) => (
        <mesh key={`c${i}`} position={[-w / 2 + i * 0.6, 0.002, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.025, 2.4]} />
          <meshBasicMaterial color="#b9dcc8" />
        </mesh>
      ))}
      {Array.from({ length: 5 }, (_, i) => (
        <mesh key={`r${i}`} position={[0, 0.002, -1.2 + i * 0.6]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[w, 0.025]} />
          <meshBasicMaterial color="#b9dcc8" />
        </mesh>
      ))}
      <mesh position={[0, 0.003, -0.9]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[w, 0.6]} />
        <meshBasicMaterial color={SHEET} transparent opacity={0.25} />
      </mesh>
      <Label ink rotation={[-Math.PI / 2, 0, 0]} position={[-w / 2 + 0.9, 0.01, -0.9]} fontSize={0.18} color={SHEET}>
        Price
      </Label>
      <Label ink rotation={[-Math.PI / 2, 0, 0]} position={[-w / 2 + 2.3, 0.01, -0.9]} fontSize={0.18} color={SHEET}>
        Stock
      </Label>
    </group>
  )
}

/** The Windows management app on a monitor. */
function AppMonitor() {
  return (
    <group position={[22.6, 0, -1.9]} rotation={[0, -0.3, 0]}>
      <Block size={[1.6, 0.85, 0.9]} radius={0.06} color="#8a6a4a" position={[0, 0.43, 0]} />
      <Block size={[0.12, 0.4, 0.12]} radius={0.03} color={STEEL} position={[0, 1.05, -0.1]} />
      <group position={[0, 1.6, -0.12]}>
        <Block size={[1.5, 0.95, 0.08]} radius={0.06} color="#20252e" />
        <Block size={[1.36, 0.8, 0.02]} radius={0.03} color="#f3f6fa" position={[0, 0, 0.05]} outline={0} />
        <Block size={[1.36, 0.12, 0.02]} radius={0.02} color="#2d6cdf" position={[0, 0.34, 0.055]} outline={0} />
        {[0.15, 0.0, -0.15, -0.3].map((y, i) => (
          <Block key={y} size={[i % 2 ? 0.9 : 1.1, 0.06, 0.02]} radius={0.01} color="#c9d0da" position={[-0.05, y, 0.055]} outline={0} />
        ))}
      </group>
    </group>
  )
}

export default function Rahkar() {
  return (
    <group position={[ORIGIN[0], ORIGIN[1], 0]}>
      {/* warehouse floor with hazard edge */}
      <Block size={[34, 0.5, 10]} radius={0.14} color={CONCRETE} position={[12, -0.25, -3]} />
      <Block size={[34, 0.03, 0.18]} radius={0.01} color="#ffc93c" position={[12, 0.01, 1.3]} outline={0} />
      <Block size={[34, 0.03, 0.18]} radius={0.01} color="#ffc93c" position={[12, 0.01, -1.3]} outline={0} />
      <SheetFloor x0={11.4} x1={15} />
      <Conveyor x0={7} x1={10} y={1.2} />
      <Conveyor x0={16.4} x1={19.2} y={1.0} />
      {DOORS.map((d) => (
        <RollerDoor key={d.name} {...d} />
      ))}
      <PalletRack x={8} />
      <PalletRack x={16.5} />
      <Webhook />
      <AppMonitor />
      {/* a few loose parcels by the doors */}
      <group position={[1.6, 0.25, -1.4]}>
        <Parcel size={0.55} />
      </group>
      <group position={[2.2, 0.2, -1.6]} rotation={[0, 0.5, 0]}>
        <Parcel size={0.42} color="#d8b07e" />
      </group>
      {[2.4, 6.3, 8.5, 13.2, 17.8, 22].map((x, i) => (
        <Coin key={x} x={x} y={[0.8, 2.0, 2.0, 0.8, 1.8, 0.8][i]} />
      ))}
    </group>
  )
}
