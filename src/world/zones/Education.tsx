// Education: an academy built from a giant notebook. Graph-paper ground with a red margin,
// book-stack stairs, a ruler bridge on pencil pillars, a chalkboard of formulas, pennants
// for each school, gold-star stickers, and a graduation cap that floats just out of reach
// (the degree is expected, not finished).

import { useMemo, useRef } from 'react'
import type { Group } from 'three'
import { zones } from '../conductor/timeline'
import { driver } from '../character/driver'
import { OUTLINE } from '../character/toon'
import { resume } from '../../data/resume'
import { Block, Coin, Float, Label, Part, progressOf, range, smooth } from './kit'
import { useZoneFrame } from './slot'

const ORIGIN = zones.education.origin
const PAPER = '#fbfbf7'
const GRID = '#cfdaf5'
const BALLPOINT = '#2d4fbf'
const MARGIN = '#e5534b'
const PENCIL = '#ffd34d'
const ERASER = '#f4a9b8'

function GraphFloor() {
  return (
    <group>
      <Block size={[32, 0.5, 9]} radius={0.1} color={PAPER} position={[11, -0.25, -3]} />
      {/* page edges on the cut face */}
      {[-0.12, -0.24, -0.36].map((y) => (
        <mesh key={y} position={[11, y, 1.52]}>
          <planeGeometry args={[31.6, 0.02]} />
          <meshBasicMaterial color="#d9d6cb" />
        </mesh>
      ))}
      {Array.from({ length: 33 }, (_, i) => (
        <mesh key={`v${i}`} position={[-5 + i, 0.004, -3]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.025, 8.8]} />
          <meshBasicMaterial color={GRID} />
        </mesh>
      ))}
      {Array.from({ length: 9 }, (_, i) => (
        <mesh key={`h${i}`} position={[11, 0.004, -7 + i]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[31.6, 0.025]} />
          <meshBasicMaterial color={GRID} />
        </mesh>
      ))}
      <mesh position={[11, 0.006, 1.05]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[31.6, 0.05]} />
        <meshBasicMaterial color={MARGIN} />
      </mesh>
    </group>
  )
}

/** A stack of books whose top is exactly at `top`. */
function BookStack({ x, top }: { x: number; top: number }) {
  const colors = ['#2d4fbf', '#e5534b', '#1e8e5a', '#ffb547', '#7c5cff']
  const n = Math.max(1, Math.round(top / 0.35))
  const h = top / n
  return (
    <group position={[x, 0, 0]}>
      {Array.from({ length: n }, (_, i) => (
        <group key={i} position={[((i * 37) % 5) * 0.02 - 0.04, h * i + h / 2, 0]} rotation={[0, ((i * 13) % 5) * 0.03 - 0.06, 0]}>
          <Block size={[1.35, h - 0.01, 1.7]} radius={0.04} color={colors[(i + Math.round(x)) % colors.length]} />
          <Block size={[1.3, h - 0.05, 1.66]} radius={0.02} color="#fffdf2" position={[0.04, 0, 0]} outline={0} />
        </group>
      ))}
    </group>
  )
}

function Pencil({ x, height }: { x: number; height: number }) {
  return (
    <group position={[x, 0, 0]}>
      <Part color={PENCIL} position={[0, height / 2 + 0.18, 0]} outline={OUTLINE.small}>
        <cylinderGeometry args={[0.16, 0.16, height - 0.36, 6]} />
      </Part>
      <Part color="#f0d8b0" position={[0, 0.09, 0]} rotation={[Math.PI, 0, 0]} outline={OUTLINE.small}>
        <coneGeometry args={[0.16, 0.18, 6]} />
      </Part>
      <Part color="#333" position={[0, 0.02, 0]} rotation={[Math.PI, 0, 0]} outline={0}>
        <coneGeometry args={[0.05, 0.05, 6]} />
      </Part>
      <Part color="#c9ced8" position={[0, height - 0.12, 0]} outline={OUTLINE.small}>
        <cylinderGeometry args={[0.165, 0.165, 0.12, 6]} />
      </Part>
      <Part color={ERASER} position={[0, height - 0.03, 0]} outline={OUTLINE.small}>
        <cylinderGeometry args={[0.16, 0.16, 0.08, 6]} />
      </Part>
    </group>
  )
}

/** The ruler bridge from x0 to x1 at height y, held up by two pencils. */
function RulerBridge({ x0, x1, y }: { x0: number; x1: number; y: number }) {
  const len = x1 - x0 + 0.6
  const cx = (x0 + x1) / 2
  return (
    <group>
      <Block size={[len, 0.14, 1.1]} radius={0.04} color={PENCIL} position={[cx, y - 0.07, 0]} />
      {Array.from({ length: Math.floor(len / 0.25) }, (_, i) => (
        <mesh key={i} position={[cx - len / 2 + 0.15 + i * 0.25, y + 0.002, 0.42]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.02, i % 4 === 0 ? 0.24 : 0.12]} />
          <meshBasicMaterial color="#5a4a20" />
        </mesh>
      ))}
      <Pencil x={x0 + 0.3} height={y - 0.14} />
      <Pencil x={x1 - 0.3} height={y - 0.14} />
    </group>
  )
}

/** The chalk lines keep clear of the middle of the board, where the university sign passes in front. */
function Chalkboard() {
  return (
    <group position={[11.5, 2.4, -5]}>
      <Block size={[9, 3.6, 0.2]} radius={0.12} color="#8a6a4a" />
      <Block size={[8.5, 3.1, 0.06]} radius={0.06} color="#2f5d4c" position={[0, 0, 0.1]} outline={0} />
      <Label position={[-2.4, 1.2, 0.15]} fontSize={0.42} color="#f3f6ef" outlineWidth={0}>
        a² + b² = c²
      </Label>
      <Label position={[2.0, 1.22, 0.15]} fontSize={0.38} color="#f3f6ef" outlineWidth={0}>
        O(n log n)
      </Label>
      <Label position={[-1.6, -0.6, 0.15]} fontSize={0.36} color="#ffe9a8" outlineWidth={0}>
        f(x) = 2x + 1
      </Label>
      <Label position={[2.4, -0.62, 0.15]} fontSize={0.36} color="#f3f6ef" outlineWidth={0}>
        if (ready) ship()
      </Label>
      <Block size={[1.2, 0.1, 0.25]} radius={0.03} color="#8a6a4a" position={[0, -1.68, 0.18]} />
      <Block size={[0.3, 0.07, 0.07]} radius={0.02} color="#ffffff" position={[-0.25, -1.6, 0.22]} outline={0} />
    </group>
  )
}

/** A school pennant on a pole. */
function Pennant({ x, title, subtitle, color }: { x: number; title: string; subtitle: string; color: string }) {
  const flag = useRef<Group>(null)
  useZoneFrame((state) => {
    if (flag.current) flag.current.rotation.y = Math.sin(state.clock.elapsedTime * 2 + x) * 0.12
  })
  return (
    <group position={[x, 0, -1.7]}>
      <Part color="#8a6a4a" position={[0, 1.6, 0]} outline={OUTLINE.small}>
        <cylinderGeometry args={[0.05, 0.06, 3.2, 8]} />
      </Part>
      <group ref={flag} position={[0.05, 2.68, 0]}>
        <Block size={[2.6, 0.82, 0.05]} radius={0.06} color={color} position={[1.3, 0, 0]} />
        <Label position={[1.3, 0.12, 0.05]} fontSize={0.22} maxWidth={2.4} textAlign="center">
          {title}
        </Label>
        <Label position={[1.3, -0.2, 0.05]} fontSize={0.13} maxWidth={2.4} textAlign="center" outlineWidth={0} color="#fffdf2">
          {subtitle}
        </Label>
      </group>
    </group>
  )
}

/** Just over his head, and low enough to clear the menu on phones. */
const CAP_Y = 2.2

/** The graduation cap: waits past the university's sign, then floats along just above his head, because the degree is still expected. */
function GraduationCap({ year }: { year: string }) {
  const ref = useRef<Group>(null)
  const homeX = 16.7
  useZoneFrame((state) => {
    const g = ref.current
    if (!g) return
    const x = driver.position.x - ORIGIN[0]
    g.position.x = Math.max(homeX, x + 0.35)
    // It hops up with him as he leaves, so he never goes through it.
    const lift = x > homeX - 1 ? Math.max(0, driver.position.y - ORIGIN[1]) : 0
    // The degree stays with the school: on the flight the cap shrinks away.
    const size = 1 - smooth(range(progressOf('paperPlane'), 0.3, 0.5))
    // Hidden once gone: its ink keeps its width at any size and would stay as a dot.
    g.visible = size > 0.02
    if (!g.visible) return
    g.scale.setScalar(size)
    g.position.y = CAP_Y + lift + Math.sin(state.clock.elapsedTime * 1.6) * 0.06
    g.rotation.y = Math.sin(state.clock.elapsedTime * 0.8) * 0.4
  })
  return (
    <group ref={ref} position={[homeX, CAP_Y, -0.2]}>
      <Block size={[1.2, 0.08, 1.2]} radius={0.02} color="#1c1f26" rotation={[0.15, 0.6, 0]} />
      <Part color="#1c1f26" position={[0, -0.2, 0]} outline={OUTLINE.small}>
        <cylinderGeometry args={[0.38, 0.42, 0.34, 18]} />
      </Part>
      <Part color={PENCIL} position={[0.42, -0.25, 0.3]} outline={OUTLINE.small}>
        <cylinderGeometry args={[0.02, 0.02, 0.5, 6]} />
      </Part>
      <group position={[0, 0.42, 0]}>
        <Block size={[0.9, 0.34, 0.05]} radius={0.14} color={PENCIL} />
        <Label ink position={[0, 0, 0.04]} fontSize={0.18}>
          {year}
        </Label>
      </group>
    </group>
  )
}

function FloatingSymbols() {
  const items = useMemo(
    () => [
      { t: '+', x: 1, y: 3.6, z: -3, c: BALLPOINT },
      { t: '=', x: 7, y: 4.4, z: -3.5, c: MARGIN },
      { t: 'x²', x: 11.2, y: 4.05, z: -3, c: BALLPOINT },
      { t: '%', x: 18, y: 4.6, z: -3.5, c: '#1e8e5a' },
      { t: '{ }', x: 4, y: 5.2, z: -6, c: '#7c5cff' },
    ],
    [],
  )
  return (
    <group>
      {items.map((s) => (
        <Float key={s.t} position={[s.x, s.y, s.z]} speed={0.7} amount={0.18}>
          <Label fontSize={0.8} color={s.c}>
            {s.t}
          </Label>
        </Float>
      ))}
    </group>
  )
}

export default function Education() {
  const khu = resume.education.find((e) => e.id === 'khu')!
  const sampad = resume.education.find((e) => e.id === 'sampad')!
  const expectedYear = khu.end.match(/\d{4}/)?.[0] ?? ''
  return (
    <group position={[ORIGIN[0], ORIGIN[1], 0]}>
      <GraphFloor />
      <BookStack x={5.6} top={0.7} />
      <BookStack x={6.8} top={1.4} />
      <BookStack x={7.9} top={2.1} />
      <RulerBridge x0={8} x1={11} y={2.1} />
      <Block size={[1.2, 0.55, 0.7]} radius={0.12} color={ERASER} position={[16.6, 0.27, -1.0]} rotation={[0, 0.3, 0]} />
      <Chalkboard />
      <Pennant x={1.2} title={sampad.shortName} subtitle={`${sampad.degree}, ${sampad.start.split(' ')[1]} – ${sampad.end.split(' ')[1]}`} color={MARGIN} />
      <Pennant x={12.6} title={khu.shortName} subtitle={`${khu.degree}, ${khu.start.split(' ')[1]} – ${expectedYear}`} color={BALLPOINT} />
      <GraduationCap year={expectedYear} />
      <FloatingSymbols />
      {[2.6, 5.6, 6.8, 9.5, 13.5, 16].map((x, i) => (
        <Coin key={x} x={x} y={[0.8, 1.7, 2.4, 2.9, 0.8, 0.8][i]} star />
      ))}
    </group>
  )
}
