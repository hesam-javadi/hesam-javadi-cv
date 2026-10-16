// The teleport effect. Snapping out, the character breaks into a drift of dust in his
// outfit's colors; at the destination the dust gathers back together, he pops in, and a
// ring flashes at his feet. Driven entirely by `conductor.snap`.

import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Color, Matrix4, Vector3, type InstancedMesh, type Mesh, type MeshBasicMaterial } from 'three'
import { conductor } from '../conductor/conductor'
import { driver } from '../character/driver'
import { HAIR, SKIN, outfits } from '../character/outfits'

const COUNT = 72
const m = new Matrix4()
const p = new Vector3()
const scratchColor = new Color()

interface Grain {
  offset: Vector3
  vel: Vector3
  scatter: Vector3
  size: number
  colorIndex: number
}

const rand = (seed: number) => {
  const x = Math.sin(seed * 12.9898) * 43758.5453
  return x - Math.floor(x)
}

export default function SnapFx() {
  const mesh = useRef<InstancedMesh>(null)
  const ring = useRef<Mesh>(null)
  const grains = useMemo<Grain[]>(
    () =>
      Array.from({ length: COUNT }, (_, i) => {
        const a = rand(i + 1) * Math.PI * 2
        const r = 0.12 + rand(i + 7) * 0.24
        return {
          offset: new Vector3(Math.cos(a) * r, 0.1 + rand(i + 3) * 1.9, Math.sin(a) * r * 0.6),
          vel: new Vector3(0.6 + rand(i + 11) * 1.6, 0.4 + rand(i + 13) * 1.4, (rand(i + 17) - 0.5) * 0.8),
          scatter: new Vector3((rand(i + 19) - 0.5) * 3.4, rand(i + 23) * 2.6 - 0.2, (rand(i + 29) - 0.5) * 1.6),
          size: 0.045 + rand(i + 31) * 0.05,
          colorIndex: i % 5,
        }
      }),
    [],
  )
  const origin = useRef(new Vector3())
  const lastPhase = useRef<'none' | 'out' | 'in'>('none')
  const palette = useMemo(() => [new Color(), new Color(), new Color(SKIN), new Color(HAIR), new Color('#ffffff')], [])

  useFrame((state) => {
    const inst = mesh.current
    if (!inst) return
    const { phase, t } = conductor.snap
    if (phase !== lastPhase.current) {
      // Each phase starts from where he stands right now.
      origin.current.copy(driver.position)
      const outfit = outfits[driver.outfit]
      palette[0].set(outfit.top.color)
      palette[1].set(outfit.bottom.color)
      grains.forEach((g, i) => inst.setColorAt(i, scratchColor.copy(palette[g.colorIndex])))
      if (inst.instanceColor) inst.instanceColor.needsUpdate = true
      lastPhase.current = phase
    }
    inst.visible = phase !== 'none'
    const sc = driver.scale
    if (inst.visible) {
      const wobble = state.clock.elapsedTime * 7
      grains.forEach((g, i) => {
        let size = g.size * sc
        if (phase === 'out') {
          // Dust lifts off the body and drifts away on the wind.
          const k = Math.max(0, (t - 0.18) / 0.82)
          p.copy(g.offset).multiplyScalar(sc).add(origin.current)
          p.addScaledVector(g.vel, k * 1.6 * sc)
          p.y += Math.sin(wobble + i) * 0.04 * k
          size *= k <= 0 ? 0 : 1 - k * 0.7
        } else {
          // Dust gathers from the air into his shape, then he pops in.
          const k = Math.min(1, t / 0.42)
          const e = 1 - Math.pow(1 - k, 3)
          p.copy(g.scatter).lerp(g.offset, e).multiplyScalar(sc).add(origin.current)
          size *= t < 0.42 ? 0.6 + e * 0.4 : Math.max(0, 1 - (t - 0.42) / 0.2)
        }
        m.makeScale(size, size, size).setPosition(p)
        inst.setMatrixAt(i, m)
      })
      inst.instanceMatrix.needsUpdate = true
    }

    // A flash ring at his feet as he re-forms.
    const r = ring.current
    if (r) {
      const show = phase === 'in' && t > 0.34
      r.visible = show
      if (show) {
        const k = (t - 0.34) / 0.66
        r.position.set(origin.current.x, origin.current.y + 0.05, origin.current.z)
        r.scale.setScalar((0.4 + k * 1.6) * sc)
        ;(r.material as MeshBasicMaterial).opacity = (1 - k) * 0.9
      }
    }
  })

  return (
    <>
      <instancedMesh ref={mesh} args={[undefined, undefined, COUNT]} frustumCulled={false} visible={false}>
        <boxGeometry args={[1, 1, 1]} />
        <meshBasicMaterial />
      </instancedMesh>
      <mesh ref={ring} rotation={[-Math.PI / 2, 0, 0]} visible={false}>
        <ringGeometry args={[0.55, 0.7, 40]} />
        <meshBasicMaterial color="#ffc93c" transparent opacity={0.9} depthWrite={false} />
      </mesh>
    </>
  )
}
