// About: the spawn level. Soft white blocks with denim trims, floating denim cubes, a
// round-glasses monument (his signature), an oversized coffee mug and a signpost to work.

import { useRef } from 'react'
import type { Group } from 'three'
import { zones } from '../conductor/timeline'
import Ground from './Ground'
import { Block, Cloud, Coin, Float, Label, Part } from './kit'
import { OUTLINE } from '../character/toon'
import { useZoneFrame } from './slot'

const DENIM = '#4f79b8'
const DENIM_LIGHT = '#a9c3e6'
const MIST = '#dde8f6'

function SpinningCube({ position, size, speed }: { position: [number, number, number]; size: number; speed: number }) {
  const ref = useRef<Group>(null)
  useZoneFrame((state) => {
    if (!ref.current) return
    ref.current.rotation.x = state.clock.elapsedTime * 0.3 * speed
    ref.current.rotation.y = state.clock.elapsedTime * 0.45 * speed
  })
  return (
    <Float position={position} speed={0.8 * speed} amount={0.15}>
      <group ref={ref}>
        <Block size={[size, size, size]} radius={size * 0.22} color={DENIM_LIGHT} />
      </group>
    </Float>
  )
}

function GlassesMonument() {
  return (
    <group position={[7.6, 0.9, -5.2]} scale={0.7}>
      {[1, -1].map((s) => (
        <group key={s} position={[s * 1.05, 1.55, 0]}>
          <Part color="#111111" outline={OUTLINE.prop}>
            <torusGeometry args={[0.85, 0.13, 14, 40]} />
          </Part>
          <mesh position={[0, 0, -0.02]}>
            <circleGeometry args={[0.8, 36]} />
            <meshBasicMaterial color="#cfe2f7" transparent opacity={0.35} depthWrite={false} />
          </mesh>
        </group>
      ))}
      <Part color="#111111" position={[0, 1.75, 0]} rotation={[0, 0, Math.PI / 2]} outline={OUTLINE.prop}>
        <capsuleGeometry args={[0.1, 0.32, 4, 10]} />
      </Part>
      {/* plinth */}
      <Block size={[1.4, 0.5, 0.9]} radius={0.12} color={MIST} position={[0, 0.25, 0]} />
      <Part color="#111111" position={[0, 0.5, 0]} outline={OUTLINE.small}>
        <cylinderGeometry args={[0.07, 0.07, 0.3, 10]} />
      </Part>
    </group>
  )
}

function Mug() {
  const steam = useRef<Group>(null)
  useZoneFrame((state) => {
    if (!steam.current) return
    steam.current.children.forEach((c, i) => {
      const t = (state.clock.elapsedTime * 0.5 + i / 3) % 1
      c.position.y = 0.55 + t * 0.7
      c.scale.setScalar(0.12 + t * 0.12)
      c.visible = t < 0.92
    })
  })
  return (
    <group position={[3.1, 0, -0.75]} rotation={[0, -0.4, 0]}>
      <Part color="#ffffff" position={[0, 0.26, 0]} outline={OUTLINE.prop}>
        <cylinderGeometry args={[0.32, 0.29, 0.52, 24]} />
      </Part>
      <Part color={DENIM} position={[0, 0.28, 0]} outline={0}>
        <cylinderGeometry args={[0.322, 0.31, 0.12, 24]} />
      </Part>
      <Part color="#5a3a26" position={[0, 0.5, 0]} outline={0}>
        <cylinderGeometry args={[0.28, 0.28, 0.02, 20]} />
      </Part>
      <Part color="#ffffff" position={[0.36, 0.28, 0]} rotation={[Math.PI / 2, 0, 0]} outline={OUTLINE.small}>
        <torusGeometry args={[0.13, 0.04, 8, 16]} />
      </Part>
      <group ref={steam}>
        {[0, 1, 2].map((i) => (
          <mesh key={i} position={[(i - 1) * 0.08, 0.6, 0]}>
            <sphereGeometry args={[1, 10, 8]} />
            <meshBasicMaterial color="#ffffff" transparent opacity={0.85} />
          </mesh>
        ))}
      </group>
    </group>
  )
}

function Signpost() {
  return (
    <group position={[12.9, 0, -0.9]}>
      <Part color="#8a6a4a" position={[0, 0.8, 0]} outline={OUTLINE.small}>
        <cylinderGeometry args={[0.06, 0.07, 1.6, 8]} />
      </Part>
      <group position={[0.25, 1.35, 0.06]} rotation={[0, 0, -0.04]}>
        <Block size={[1.5, 0.42, 0.08]} radius={0.06} color="#ffffff" />
        <Label ink position={[-0.08, 0, 0.05]} fontSize={0.2}>
          To work
        </Label>
        <Part color={DENIM} position={[0.62, 0, 0.05]} rotation={[0, 0, -Math.PI / 2]} outline={0}>
          <coneGeometry args={[0.1, 0.18, 3]} />
        </Part>
      </group>
    </group>
  )
}

function SpawnPad() {
  const ring = useRef<Group>(null)
  useZoneFrame((state) => {
    if (ring.current) ring.current.rotation.y = state.clock.elapsedTime * 0.6
  })
  return (
    <group position={[0.4, 0.02, 0]}>
      <Part color="#ffffff" outline={OUTLINE.prop}>
        <cylinderGeometry args={[0.85, 0.9, 0.08, 36]} />
      </Part>
      <group ref={ring}>
        {Array.from({ length: 8 }, (_, i) => (
          <Part key={i} color={i % 2 ? DENIM : '#ffc93c'} position={[Math.cos((i / 8) * Math.PI * 2) * 0.68, 0.06, Math.sin((i / 8) * Math.PI * 2) * 0.68]} outline={0}>
            <sphereGeometry args={[0.06, 8, 6]} />
          </Part>
        ))}
      </group>
    </group>
  )
}

export default function About() {
  const zone = zones.about
  return (
    <group>
      <Ground zone={zone} top="#ffffff" side={MIST} />
      {/* denim trim along the platforms' front edge */}
      <group position={[zone.origin[0], zone.origin[1], 0]}>
        <Block size={[5.5, 0.12, 0.05]} radius={0.04} color={DENIM} position={[2.3, -0.3, 1.23]} outline={0} />
        <Block size={[3.1, 0.12, 0.05]} radius={0.04} color={DENIM} position={[7.3, 0.6, 1.23]} outline={0} />
        <Block size={[4.9, 0.12, 0.05]} radius={0.04} color={DENIM} position={[12, -0.3, 1.23]} outline={0} />
        <SpawnPad />
        <Mug />
        <GlassesMonument />
        <Signpost />
        <SpinningCube position={[2.4, 3.1, -4.5]} size={0.7} speed={1} />
        <SpinningCube position={[9.6, 3.6, -5.5]} size={0.9} speed={0.7} />
        <SpinningCube position={[13.6, 2.4, -3.6]} size={0.5} speed={1.3} />
        <Cloud position={[-2, 4.2, -9]} scale={1.6} />
        <Cloud position={[6, 5.2, -11]} scale={2} />
        <Cloud position={[15, 4.4, -9]} scale={1.4} />
        <Coin x={2} y={0.75} />
        <Coin x={5.4} y={1.85} />
        <Coin x={7.3} y={1.75} />
        <Coin x={9.2} y={1.75} />
        <Coin x={11.6} y={0.75} />
      </group>
    </group>
  )
}
