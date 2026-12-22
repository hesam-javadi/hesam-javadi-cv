// Far scenery that can be seen from the areas on either side: mountains, a row of houses.

import { useEffect, useRef, type ReactNode } from 'react'
import { Mesh, MeshBasicMaterial, type Group } from 'three'
import { conductor } from '../conductor/conductor'
import type { ZoneId } from '../conductor/timeline'
import { presence } from './presence'
import { useZoneFrame } from './slot'

/** The same colours, see-through, and dissolving into mist between two world heights. */
function hazy(source: MeshBasicMaterial, foot: [number, number]) {
  const m = source.clone()
  m.transparent = true
  m.onBeforeCompile = (shader) => {
    shader.uniforms.foot = { value: foot }
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying float vHeight;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvHeight = (modelMatrix * vec4(transformed, 1.0)).y;')
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec2 foot;\nvarying float vHeight;')
      .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.a *= smoothstep(foot.x, foot.y, vHeight);')
  }
  return m
}

const fade = (materials: MeshBasicMaterial[], opacity: number) => materials.forEach((m) => (m.opacity = opacity))

/**
 * Fades its unlit meshes in and out as he nears and leaves the area. `mist` is the pair of world
 * heights its foot dissolves between, so a mountain never ends in a hard line in mid-air.
 */
export default function Backdrop({ zone, mist, children }: { zone: ZoneId; mist: [number, number]; children: ReactNode }) {
  const ref = useRef<Group>(null)
  const materials = useRef<MeshBasicMaterial[]>([])
  const [from, to] = mist

  useEffect(() => {
    const swapped = new Map<MeshBasicMaterial, MeshBasicMaterial>()
    const meshes: [Mesh, MeshBasicMaterial][] = []
    ref.current?.traverse((o) => {
      if (!(o instanceof Mesh) || !(o.material instanceof MeshBasicMaterial)) return
      const source = o.material
      if (!swapped.has(source)) swapped.set(source, hazy(source, [from, to]))
      meshes.push([o, source])
      o.material = swapped.get(source)
    })
    materials.current = [...swapped.values()]
    return () => {
      meshes.forEach(([mesh, source]) => (mesh.material = source))
      swapped.forEach((m) => m.dispose())
    }
  }, [from, to])

  useZoneFrame(() => {
    const shown = presence(zone, conductor.smooth)
    if (ref.current) ref.current.visible = shown > 0
    fade(materials.current, shown)
  })

  return <group ref={ref}>{children}</group>
}
