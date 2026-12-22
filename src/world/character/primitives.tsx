import { isValidElement, useContext, useLayoutEffect, useRef, type ReactNode } from 'react'
import type { ThreeElements } from '@react-three/fiber'
import { BufferGeometry, Mesh, MeshToonMaterial, type Group } from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import { OUTLINE, OutlineContext, SoftContext, softToon, toonRamp } from './toon'
import { inkGeometry, inkMaterial, noRaycast } from './ink'

type MeshProps = ThreeElements['mesh']

// ---------- shared resources ----------
// Hundreds of parts share a handful of colours and box sizes. Sharing one material per colour
// and one geometry per box size keeps the GPU state small and makes building a zone cheap.

const materials = new Map<string, MeshToonMaterial>()

/** The toon material for a colour, shared by every part of that colour. */
function toonMaterial(color: string, soft: boolean) {
  const key = soft ? `${color}|soft` : color
  let m = materials.get(key)
  if (!m) {
    m = soft ? softToon({ color }) : new MeshToonMaterial({ color, gradientMap: toonRamp })
    materials.set(key, m)
  }
  return m
}

const boxes = new Map<string, BufferGeometry>()

/**
 * A rounded box, cached by size. Corner detail follows the radius: tight corners need fewer
 * steps. Indexed, with smooth normals at every shared corner, so the ink outline can use it
 * as it is.
 */
function roundedBox(w: number, h: number, d: number, radius: number) {
  const key = `${w}|${h}|${d}|${radius}`
  let g = boxes.get(key)
  if (!g) {
    const segments = radius < 0.05 ? 2 : radius < 0.15 ? 3 : 4
    const box = new RoundedBoxGeometry(w, h, d, segments, radius)
    box.deleteAttribute('uv')
    g = mergeVertices(box)
    box.dispose()
    boxes.set(key, g)
  }
  return g
}

/** Geometries whose normals are already continuous; their outlines need no extra smoothing pass. */
const SMOOTH = /^(sphere|capsule|torus|tube)Geometry$/

// ---------- ink ----------

/**
 * An ink outline for its parent mesh, whatever geometry the parent ends up with. `smooth`
 * shapes reuse their own geometry; hard-edged ones get a shared smoothed hull.
 */
export function Ink({ px, smooth = false }: { px: number; smooth?: boolean }) {
  const ref = useRef<Group>(null)
  useLayoutEffect(() => {
    const group = ref.current
    const parent = group?.parent as Mesh | null | undefined
    if (!group || !parent?.geometry) return
    const geometry = inkGeometry(parent.geometry, smooth)
    const hull = group.children[0] as Mesh | undefined
    if (hull) {
      hull.geometry = geometry
      hull.material = inkMaterial(px, smooth)
      return
    }
    const mesh = new Mesh(geometry, inkMaterial(px, smooth))
    mesh.raycast = noRaycast
    group.add(mesh)
  })
  return <group ref={ref} />
}

// ---------- parts ----------

/**
 * A toon-shaded mesh with an optional ink outline. Children (or `geometry`) supply the shape;
 * `smooth` says a custom geometry already has continuous normals.
 */
export function Part({
  color,
  outline = OUTLINE.body,
  smooth: smoothShape,
  children,
  ...props
}: MeshProps & { color: string; outline?: number; smooth?: boolean; children?: ReactNode }) {
  const outlines = useContext(OutlineContext)
  const soft = useContext(SoftContext)
  const smooth = smoothShape ?? (isValidElement(children) && typeof children.type === 'string' && SMOOTH.test(children.type))
  return (
    <mesh {...props} material={toonMaterial(color, soft)}>
      {children}
      {outlines && outline > 0 && <Ink px={outline} smooth={smooth} />}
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
  const outlines = useContext(OutlineContext)
  const soft = useContext(SoftContext)
  const geometry = roundedBox(size[0], size[1], size[2], radius)
  return (
    <mesh geometry={geometry} material={toonMaterial(color, soft)} position={position} rotation={rotation} scale={scale} name={name}>
      {outlines && outline > 0 && <mesh geometry={geometry} material={inkMaterial(outline)} raycast={noRaycast} />}
    </mesh>
  )
}
