import { useContext, type ReactNode } from 'react'
import { Outlines, RoundedBox } from '@react-three/drei'
import { useThree, type ThreeElements } from '@react-three/fiber'
import { INK, OUTLINE, OutlineContext, toonRamp } from './toon'

type MeshProps = ThreeElements['mesh']


/** A toon-shaded mesh with an optional ink outline. Children supply the geometry. */
export function Part({
  color,
  outline = OUTLINE.body,
  children,
  ...props
}: MeshProps & { color: string; outline?: number; children?: ReactNode }) {
  const dpr = useThree((s) => s.viewport.dpr)
  const outlines = useContext(OutlineContext)
  return (
    <mesh {...props}>
      {children}
      <meshToonMaterial color={color} gradientMap={toonRamp} />
      {outlines && outline > 0 && <Outlines thickness={outline * dpr} color={INK} />}
    </mesh>
  )
}

/** Rounded box variant of Part. */
type Vec3 = [number, number, number]

export function Block({
  size,
  radius = 0.05,
  color,
  outline = OUTLINE.body,
  position,
  rotation,
  scale,
  name,
}: {
  size: Vec3
  radius?: number
  color: string
  outline?: number
  position?: Vec3
  rotation?: Vec3
  scale?: Vec3 | number
  name?: string
}) {
  const dpr = useThree((s) => s.viewport.dpr)
  const outlines = useContext(OutlineContext)
  return (
    <RoundedBox args={size} radius={radius} smoothness={3} position={position} rotation={rotation} scale={scale} name={name}>
      <meshToonMaterial color={color} gradientMap={toonRamp} />
      {outlines && outline > 0 && <Outlines thickness={outline * dpr} color={INK} />}
    </RoundedBox>
  )
}
