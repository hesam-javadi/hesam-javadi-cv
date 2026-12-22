// Shared building blocks for the zone worlds: text labels, progress helpers, clouds and
// collectible coins. Everything is toon-shaded with ink outlines like the character.

import { useMemo, useRef, type ReactNode } from 'react'
import { Text } from '@react-three/drei'
import { type ThreeElements } from '@react-three/fiber'
import { ExtrudeGeometry, MathUtils, Shape, Vector3, type Group } from 'three'
import labelFont from '@fontsource/atkinson-hyperlegible-next/files/atkinson-hyperlegible-next-latin-700-normal.woff?url'
import monoFont from '@fontsource/space-mono/files/space-mono-latin-700-normal.woff?url'
import { conductor } from '../conductor/conductor'
import { emit } from '../events'
import { segments, type TransitionId, type ZoneId } from '../conductor/timeline'
import { driver } from '../character/driver'
import { Part } from '../character/primitives'
import { OUTLINE } from '../character/toon'
import { useZoneFrame } from './slot'

export { Block, Part } from '../character/primitives'

const tmp = new Vector3()

const segIndex = new Map<string, { start: number; end: number }>()
for (const s of segments) segIndex.set(s.kind === 'zone' ? s.zone.id : s.transition.id, { start: s.start, end: s.end })

/** 0..1 progress through a zone or transition, from the story position (0 before, 1 after). */
export function progressOf(id: ZoneId | TransitionId) {
  const seg = segIndex.get(id)!
  return MathUtils.clamp((conductor.smooth - seg.start) / (seg.end - seg.start), 0, 1)
}

export const lerp = MathUtils.lerp
export const clamp01 = (v: number) => MathUtils.clamp(v, 0, 1)
export const range = (t: number, a: number, b: number) => clamp01((t - a) / (b - a))
export const smooth = (t: number) => {
  const x = clamp01(t)
  return x * x * (3 - 2 * x)
}

type TextProps = Omit<React.ComponentProps<typeof Text>, 'font'>

/** Bold sticker-style label: paper text with an ink outline, or ink text when `ink` is set. */
export function Label({ children, mono, ink, ...props }: TextProps & { children: ReactNode; mono?: boolean; ink?: boolean }) {
  return (
    <Text
      font={mono ? monoFont : labelFont}
      anchorX="center"
      anchorY="middle"
      color={ink ? '#000000' : '#ffffff'}
      outlineWidth={ink ? 0 : '7%'}
      outlineColor="#000000"
      {...props}
    >
      {children}
    </Text>
  )
}

/** A puffy toon cloud made of overlapping spheres. */
export function Cloud({ scale = 1, color = '#ffffff', outline = OUTLINE.prop, ...props }: ThreeElements['group'] & { scale?: number; color?: string; outline?: number }) {
  const puffs = useMemo(
    () => [
      [0, 0, 0, 0.62],
      [0.62, -0.08, 0.05, 0.48],
      [-0.6, -0.1, 0.02, 0.46],
      [0.25, 0.3, -0.05, 0.45],
      [-0.25, 0.22, 0.05, 0.4],
    ],
    [],
  )
  return (
    <group scale={scale} {...props}>
      {puffs.map(([x, y, z, r], i) => (
        <Part key={i} color={color} position={[x, y, z]} outline={outline}>
          <sphereGeometry args={[r, 18, 14]} />
        </Part>
      ))}
    </group>
  )
}

/**
 * A spinning coin that pops and vanishes when the character walks past it, and comes back
 * when he walks back. Purely a function of position, so it is reversible.
 */
export function Coin({ x, y, z = 0, color = '#f2c14e', star }: { x: number; y: number; z?: number; color?: string; star?: boolean }) {
  const ref = useRef<Group>(null)
  const worldX = useRef<number | null>(null)
  const lastPast = useRef(0)
  useZoneFrame((state) => {
    const g = ref.current
    if (!g) return
    if (worldX.current === null) worldX.current = g.parent ? g.parent.getWorldPosition(tmp).x + x : x
    const past = driver.position.x - worldX.current
    // Walking into it forwards picks it up. A longer stride than this is a section jump.
    if (lastPast.current < 0 && past >= 0 && past - lastPast.current < 1) {
      g.getWorldPosition(tmp)
      emit({ type: 'coin', x: tmp.x, y: tmp.y, z: tmp.z })
    }
    lastPast.current = past
    const collected = clamp01(past / 0.5)
    g.rotation.y = state.clock.elapsedTime * 3 + x
    g.position.y = y + Math.sin(state.clock.elapsedTime * 2 + x) * 0.06 + collected * 0.9
    const s = collected < 1 ? 1 + collected * 0.4 : 0
    g.scale.setScalar(Math.max(0.0001, s * (1 - collected * 0.9)))
    g.visible = collected < 1
  })
  return (
    <group ref={ref} position={[x, y, z]}>
      {star ? (
        <Part color={color} outline={OUTLINE.small} geometry={starGeometry} />
      ) : (
        <>
          <Part color={color} rotation={[Math.PI / 2, 0, 0]} outline={OUTLINE.small}>
            <cylinderGeometry args={[0.18, 0.18, 0.05, 20]} />
          </Part>
          <Part color="#fff3c4" position={[0, 0, 0.028]} rotation={[Math.PI / 2, 0, 0]} outline={0}>
            <cylinderGeometry args={[0.1, 0.1, 0.01, 16]} />
          </Part>
        </>
      )}
    </group>
  )
}

/** A five-pointed sticker star, extruded a little. */
function makeStar() {
  const shape = new Shape()
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? 0.22 : 0.1
    const a = (i / 10) * Math.PI * 2 + Math.PI / 2
    const px = Math.cos(a) * r
    const py = Math.sin(a) * r
    if (i === 0) shape.moveTo(px, py)
    else shape.lineTo(px, py)
  }
  shape.closePath()
  const g = new ExtrudeGeometry(shape, { depth: 0.05, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 1 })
  g.translate(0, 0, -0.025)
  return g
}

const starGeometry = makeStar()

/** Gentle bob for floating props. */
export function Float({ speed = 1, amount = 0.08, children, ...props }: ThreeElements['group'] & { speed?: number; amount?: number }) {
  const ref = useRef<Group>(null)
  // A stable per-prop phase derived from where it floats, so neighbours don't bob in sync.
  const pos = props.position as [number, number, number] | undefined
  const seed = pos ? pos[0] * 1.37 + pos[1] * 0.71 : 0
  useZoneFrame((state) => {
    if (!ref.current) return
    ref.current.position.y = Math.sin(state.clock.elapsedTime * speed + seed) * amount
    ref.current.rotation.z = Math.sin(state.clock.elapsedTime * speed * 0.7 + seed) * amount * 0.4
  })
  return (
    <group {...props}>
      <group ref={ref}>{children}</group>
    </group>
  )
}
