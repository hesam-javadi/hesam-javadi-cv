import { useLayoutEffect, useMemo, useRef } from 'react'
import { Color, Matrix4, type InstancedMesh } from 'three'
import { useZoneFrame } from '../slot'

export interface Cell {
  at: [number, number, number]
  size: [number, number, number]
}

/** Little lit panels that each change colour on their own, drawn together: screens and lamps. */
export function Cells({ cells, paint }: { cells: Cell[]; paint: (index: number, out: Color) => void }) {
  const ref = useRef<InstancedMesh>(null)
  const color = useMemo(() => new Color(), [])
  useLayoutEffect(() => {
    const mesh = ref.current
    if (!mesh) return
    const m = new Matrix4()
    cells.forEach(({ at, size }, i) => {
      mesh.setMatrixAt(i, m.makeScale(...size).setPosition(...at))
      mesh.setColorAt(i, color)
    })
    mesh.instanceMatrix.needsUpdate = true
    mesh.computeBoundingSphere()
  }, [cells, color])
  useZoneFrame(() => {
    const mesh = ref.current
    if (!mesh?.instanceColor) return
    for (let i = 0; i < cells.length; i++) {
      paint(i, color)
      mesh.setColorAt(i, color)
    }
    mesh.instanceColor.needsUpdate = true
  })
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, cells.length]}>
      <boxGeometry />
      <meshBasicMaterial />
    </instancedMesh>
  )
}
