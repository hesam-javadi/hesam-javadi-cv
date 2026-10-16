// Kasbotech: a bright trading floor whose terrain is a giant candlestick chart. A ticker
// runs across the chart wall, service boxes pass message capsules through glass tubes
// (inter-service communication), there is a demo-trading corner, a pile of literal logs
// (log management), and a little DigiDental booth.

import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Line } from '@react-three/drei'
import { CatmullRomCurve3, TubeGeometry, Vector3, type Group, type Mesh } from 'three'
import { zones } from '../conductor/timeline'
import { OUTLINE } from '../character/toon'
import { Block, Coin, Label, Part } from './kit'

const ORIGIN = zones.kasbotech.origin
const GREEN = '#16c784'
const RED = '#ea3943'
const FLOOR = '#e9edf2'
const INK = '#1c1f26'

/** The walking segments as candles: green when the price went up, red when it went down. */
function Candles() {
  const candles = useMemo(() => {
    const path = zones.kasbotech.path
    const out: { x: number; w: number; top: number; bottom: number; up: boolean }[] = []
    let prevTop = 0.2
    for (let i = 1; i < path.length; i++) {
      const a = path[i - 1]
      const b = path[i]
      if (b.jump) continue
      const top = a.y
      out.push({ x: (a.x + b.x) / 2, w: b.x - a.x + 0.35, top, bottom: Math.min(prevTop, top) - 0.7, up: top >= prevTop })
      prevTop = top
    }
    return out
  }, [])
  return (
    <group>
      {candles.map((c, i) => {
        const h = c.top - c.bottom
        return (
          <group key={i} position={[c.x, 0, 0]}>
            <Block size={[c.w, h, 1.6]} radius={0.12} color={c.up ? GREEN : RED} position={[0, c.bottom + h / 2, 0]} />
            <Part color={INK} position={[0, c.bottom / 2, 0]} outline={0}>
              <cylinderGeometry args={[0.05, 0.05, Math.max(0.05, c.bottom), 6]} />
            </Part>
          </group>
        )
      })}
    </group>
  )
}

function ChartWall() {
  const ticker = useRef<Group>(null)
  const items = useMemo(
    () => ['TradeOne +4.2%', 'Orders +1.8%', 'Requests +3.1%', 'Latency -12ms', 'Demo +9.9%', 'Ledger +0.7%'],
    [],
  )
  const spacing = 4.6
  useFrame((state) => {
    if (!ticker.current) return
    const total = items.length * spacing
    ticker.current.children.forEach((c, i) => {
      const x = ((i * spacing - state.clock.elapsedTime * 1.2) % total + total) % total
      c.position.x = x - total / 2 + 13
    })
  })
  const chart = useMemo(
    () => [
      [0, 1.4], [2, 1.9], [4, 1.6], [6, 2.6], [8, 2.3], [10, 3.2], [12, 2.9], [14, 3.8], [16, 3.4], [18, 4.3], [20, 4.0], [22, 4.9], [24, 4.6], [26, 5.3],
    ].map(([x, y]) => new Vector3(x, y, 0)),
    [],
  )
  return (
    <group position={[0, 0, -6.5]}>
      <Block size={[30, 7, 0.3]} radius={0.3} color="#f7f9fb" position={[13, 3.5, 0]} />
      {Array.from({ length: 7 }, (_, i) => (
        <mesh key={`h${i}`} position={[13, 0.8 + i * 0.95, 0.17]}>
          <planeGeometry args={[29, 0.025]} />
          <meshBasicMaterial color="#d7dee7" />
        </mesh>
      ))}
      {Array.from({ length: 15 }, (_, i) => (
        <mesh key={`v${i}`} position={[-0.5 + i * 2, 3.3, 0.17]}>
          <planeGeometry args={[0.025, 6]} />
          <meshBasicMaterial color="#d7dee7" />
        </mesh>
      ))}
      <group position={[0, 0, 0.2]}>
        <Line points={chart} color={GREEN} lineWidth={4} />
      </group>
      {/* ticker band */}
      <Block size={[30, 0.7, 0.2]} radius={0.12} color={INK} position={[13, 6.55, 0.25]} />
      <group ref={ticker} position={[0, 6.55, 0.4]}>
        {items.map((t) => (
          <Label key={t} mono fontSize={0.3} color={t.includes('-') ? '#ff6b7a' : '#3ee6a3'} outlineWidth={0}>
            {t}
          </Label>
        ))}
      </group>
    </group>
  )
}

/** Low-poly bull and bear statues. */
function Statue({ x, kind }: { x: number; kind: 'bull' | 'bear' }) {
  const color = kind === 'bull' ? GREEN : RED
  return (
    <group position={[x, 0, -3.4]} rotation={[0, kind === 'bull' ? 0.5 : -0.5, 0]}>
      <Block size={[1.8, 0.4, 1.0]} radius={0.08} color="#cfd6df" position={[0, 0.2, 0]} />
      <Block size={[1.5, 0.75, 0.75]} radius={0.3} color={color} position={[0, 1.0, 0]} />
      <Block size={[0.6, 0.55, 0.55]} radius={0.2} color={color} position={[kind === 'bull' ? 0.85 : 0.8, 1.2, 0]} />
      {[[-0.5, 0.2], [0.5, 0.2], [-0.5, -0.2], [0.5, -0.2]].map(([lx, lz], i) => (
        <Part key={i} color={color} position={[lx, 0.55, lz]} outline={OUTLINE.small}>
          <cylinderGeometry args={[0.1, 0.1, 0.4, 6]} />
        </Part>
      ))}
      {kind === 'bull'
        ? [1, -1].map((s) => (
            <Part key={s} color="#fff3c4" position={[1.05, 1.55, s * 0.24]} rotation={[s * 0.5, 0, -0.4]} outline={OUTLINE.small}>
              <coneGeometry args={[0.06, 0.32, 6]} />
            </Part>
          ))
        : [1, -1].map((s) => (
            <Part key={s} color={color} position={[0.8, 1.5, s * 0.2]} outline={OUTLINE.small}>
              <sphereGeometry args={[0.1, 8, 6]} />
            </Part>
          ))}
      <Part color={color} position={[0, 2.25, 0]} rotation={[0, 0, kind === 'bull' ? 0 : Math.PI]} outline={OUTLINE.small}>
        <coneGeometry args={[0.22, 0.34, 3]} />
      </Part>
    </group>
  )
}

/** Services passing message capsules through glass tubes. */
function Services() {
  const boxes = useMemo(
    () => [
      { x: 7.5, label: 'Orders' },
      { x: 13, label: 'Matching' },
      { x: 18.5, label: 'Ledger' },
    ],
    [],
  )
  const tubes = useMemo(() => {
    const arr: CatmullRomCurve3[] = []
    for (let i = 0; i < boxes.length - 1; i++) {
      const a = new Vector3(boxes[i].x + 0.7, 1.35, -3.6)
      const b = new Vector3(boxes[i + 1].x - 0.7, 1.35, -3.6)
      const mid = new Vector3((a.x + b.x) / 2, 2.5, -3.6)
      arr.push(new CatmullRomCurve3([a, mid, b]))
    }
    return arr
  }, [boxes])
  const geoms = useMemo(() => tubes.map((c) => new TubeGeometry(c, 24, 0.13, 10, false)), [tubes])
  const caps = useRef<(Mesh | null)[]>([])
  const tmp = useMemo(() => new Vector3(), [])
  useFrame((state) => {
    tubes.forEach((c, i) => {
      for (let k = 0; k < 2; k++) {
        const m = caps.current[i * 2 + k]
        if (!m) continue
        const t = (state.clock.elapsedTime * 0.45 + k * 0.5 + i * 0.2) % 1
        c.getPointAt(t, tmp)
        m.position.copy(tmp)
      }
    })
  })
  return (
    <group>
      {boxes.map((b) => (
        <group key={b.label} position={[b.x, 0, -3.6]}>
          <Block size={[1.5, 1.5, 1.1]} radius={0.18} color="#ffffff" position={[0, 0.75, 0]} />
          <Block size={[1.2, 0.36, 0.06]} radius={0.06} color={INK} position={[0, 1.05, 0.56]} outline={0} />
          <Label mono position={[0, 1.05, 0.6]} fontSize={0.16} color="#3ee6a3" outlineWidth={0}>
            {b.label}
          </Label>
          <Block size={[0.9, 0.08, 0.05]} radius={0.02} color={GREEN} position={[0, 0.55, 0.56]} outline={0} />
          <Block size={[0.6, 0.08, 0.05]} radius={0.02} color="#c9d0da" position={[0, 0.38, 0.56]} outline={0} />
        </group>
      ))}
      {geoms.map((g, i) => (
        <mesh key={i} geometry={g}>
          <meshBasicMaterial color="#bfe9ff" transparent opacity={0.35} depthWrite={false} />
        </mesh>
      ))}
      {tubes.flatMap((_, i) =>
        [0, 1].map((k) => (
          <mesh key={`${i}-${k}`} ref={(m) => void (caps.current[i * 2 + k] = m)} rotation={[0, 0, Math.PI / 2]}>
            <capsuleGeometry args={[0.08, 0.16, 4, 8]} />
            <meshBasicMaterial color={k ? GREEN : '#ffc93c'} />
          </mesh>
        )),
      )}
    </group>
  )
}

function DemoCorner() {
  return (
    <group position={[9.2, 0, -1.4]}>
      <group position={[0, 1.6, 0]}>
        <Block size={[1.7, 0.45, 0.08]} radius={0.18} color="#ffc93c" />
        <Label ink position={[0, 0, 0.05]} fontSize={0.19}>
          Demo trading
        </Label>
      </group>
      <Part color="#c9d0da" position={[0, 0.7, -0.05]} outline={OUTLINE.small}>
        <cylinderGeometry args={[0.04, 0.04, 1.4, 6]} />
      </Part>
      {[0, 1, 2, 3].map((i) => (
        <Part key={i} color="#f2c14e" position={[0.5, 0.06 + i * 0.09, 0.2]} outline={OUTLINE.small}>
          <cylinderGeometry args={[0.2, 0.2, 0.08, 18]} />
        </Part>
      ))}
      {[0, 1].map((i) => (
        <Part key={i} color="#f2c14e" position={[-0.4, 0.06 + i * 0.09, 0.25]} outline={OUTLINE.small}>
          <cylinderGeometry args={[0.2, 0.2, 0.08, 18]} />
        </Part>
      ))}
    </group>
  )
}

/** Log management, taken literally. */
function LogPile() {
  const logs = useMemo(
    () => [
      [0, 0.2, 0], [0.42, 0.2, 0], [0.84, 0.2, 0], [0.21, 0.55, 0], [0.63, 0.55, 0], [0.42, 0.9, 0],
    ],
    [],
  )
  return (
    <group position={[20.6, 0, -2.2]}>
      {logs.map(([x, y, z], i) => (
        <group key={i} position={[x, y, z]} rotation={[Math.PI / 2, 0, 0]}>
          <Part color="#a7743f" outline={OUTLINE.small}>
            <cylinderGeometry args={[0.2, 0.2, 1.2, 12]} />
          </Part>
          <Part color="#e8c48e" position={[0, 0.605, 0]} outline={0}>
            <cylinderGeometry args={[0.15, 0.15, 0.01, 12]} />
          </Part>
        </group>
      ))}
      <group position={[0.42, 1.55, 0.5]}>
        <Block size={[0.8, 0.32, 0.06]} radius={0.12} color="#ffffff" />
        <Label ink position={[0, 0, 0.04]} fontSize={0.16}>
          logs
        </Label>
      </group>
    </group>
  )
}

function DentalBooth() {
  return (
    <group position={[25.2, 0, -2.6]}>
      <Block size={[1.6, 1.3, 1.0]} radius={0.15} color="#eaf6ff" position={[0, 0.65, 0]} />
      {/* a friendly tooth */}
      <group position={[0, 1.75, 0.1]}>
        <Part color="#ffffff" scale={[1, 0.85, 0.9]} outline={OUTLINE.prop}>
          <sphereGeometry args={[0.38, 18, 14]} />
        </Part>
        {[1, -1].map((s) => (
          <Part key={s} color="#ffffff" position={[s * 0.16, -0.35, 0]} outline={OUTLINE.small}>
            <capsuleGeometry args={[0.1, 0.2, 4, 8]} />
          </Part>
        ))}
      </group>
      <group position={[0, 0.85, 0.52]}>
        <Block size={[1.35, 0.32, 0.05]} radius={0.1} color="#2d9bf0" outline={0} />
        <Label position={[0, 0, 0.04]} fontSize={0.14}>
          DigiDental
        </Label>
      </group>
    </group>
  )
}

export default function Kasbotech() {
  return (
    <group position={[ORIGIN[0], ORIGIN[1], 0]}>
      {/* trading floor */}
      <Block size={[34, 0.3, 9]} radius={0.12} color={FLOOR} position={[13, -0.15, -2.4]} outline={0} />
      {Array.from({ length: 12 }, (_, i) => (
        <mesh key={i} position={[-2 + i * 3, 0.005, -2.4]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.03, 8.5]} />
          <meshBasicMaterial color="#d3dae3" />
        </mesh>
      ))}
      <Candles />
      <ChartWall />
      <Statue x={1.2} kind="bull" />
      <Statue x={23.2} kind="bear" />
      <Services />
      <DemoCorner />
      <LogPile />
      <DentalBooth />
      {[3.5, 7.1, 12.5, 16.2, 20.2, 24.5].map((x, i) => (
        <Coin key={x} x={x} y={[2.1, 2.6, 3.0, 2.2, 3.4, 2.0][i]} />
      ))}
    </group>
  )
}
