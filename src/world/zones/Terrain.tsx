import { useContext, useMemo } from 'react'
import { ExtrudeGeometry, MeshToonMaterial, Shape } from 'three'
import { toonRamp, OUTLINE } from '../character/toon'
import { Ink } from '../character/primitives'
import { OutlineContext } from '../character/toon'

/**
 * Extruded terrain from a polyline of (x, y) surface points in zone-local units. The top
 * and sides get `top` (grass), the cut face toward the camera gets `face` (earth), like a
 * platformer cross-section.
 */
export default function Terrain({
  points,
  bottom = -6,
  depth = 2.6,
  top,
  face,
}: {
  points: [number, number][]
  bottom?: number
  depth?: number
  top: string
  face: string
}) {
  const outlines = useContext(OutlineContext)
  const geometry = useMemo(() => {
    const shape = new Shape()
    shape.moveTo(points[0][0], bottom)
    for (const [x, y] of points) shape.lineTo(x, y)
    shape.lineTo(points[points.length - 1][0], bottom)
    shape.closePath()
    const g = new ExtrudeGeometry(shape, {
      depth,
      bevelEnabled: true,
      bevelSize: 0.08,
      bevelThickness: 0.08,
      bevelSegments: 3,
      curveSegments: 4,
    })
    g.translate(0, 0, -depth / 2)
    return g
  }, [points, bottom, depth])

  const materials = useMemo(
    () => [new MeshToonMaterial({ color: face, gradientMap: toonRamp }), new MeshToonMaterial({ color: top, gradientMap: toonRamp })],
    [face, top],
  )

  return (
    <mesh geometry={geometry} material={materials}>
      {outlines && <Ink px={OUTLINE.prop} smooth />}
    </mesh>
  )
}
