// Little puffs of dust where his feet meet the ground: a ring of them when he lands (more from
// higher up), and a small one behind him as he sets off. One instanced mesh, so one draw call,
// and nothing is drawn while there is no dust.

import { useEffect, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Matrix4, type InstancedMesh } from 'three'
import { conductor } from '../conductor/conductor'
import { driver } from '../character/driver'
import { onWorldEvent } from '../events'
import { world } from '../state'

const COUNT = 24
const LIFE = 0.5
const m = new Matrix4()

interface Puff {
  x: number
  y: number
  z: number
  vx: number
  vy: number
  size: number
  age: number
}

// A fixed pool, oldest reused first.
const puffs: Puff[] = Array.from({ length: COUNT }, () => ({ x: 0, y: 0, z: 0, vx: 0, vy: 0, size: 0, age: LIFE }))
let next = 0

function add(vx: number, vy: number, size: number, z: number) {
  const p = puffs[next++ % COUNT]
  p.x = driver.position.x + Math.sign(vx) * 0.12
  p.y = (Number.isNaN(world.ground) ? driver.position.y : world.ground) + 0.05
  p.z = z
  p.vx = vx
  p.vy = vy
  p.size = size
  p.age = 0
}

export default function DustPuffs() {
  const ref = useRef<InstancedMesh>(null)
  const walking = useRef(false)

  useEffect(
    () =>
      onWorldEvent((e) => {
        if (e.type !== 'land' || conductor.reducedMotion) return
        const force = Math.min(1, 0.45 + e.height * 0.3)
        for (let i = 0; i < 8; i++) {
          const side = i % 2 ? 1 : -1
          add(side * (0.7 + (i >> 1) * 0.35) * force, 0.25 + ((i * 7) % 4) * 0.12, (0.07 + ((i * 5) % 3) * 0.02) * (0.6 + force * 0.5), 0.35 - (i >> 1) * 0.2)
        }
      }),
    [],
  )

  useFrame((_, delta) => {
    const mesh = ref.current
    if (!mesh) return
    const dt = Math.min(delta, 1 / 30)

    const moving = conductor.input !== 0 && !conductor.traveling
    if (moving && !walking.current && !conductor.reducedMotion) {
      for (let i = 0; i < 3; i++) add(-conductor.direction * (0.4 + i * 0.25), 0.25 + i * 0.08, 0.05 + i * 0.012, 0.15 - i * 0.15)
    }
    walking.current = moving

    let live = 0
    for (const p of puffs) {
      if (p.age >= LIFE) continue
      p.age += dt
      const k = Math.min(p.age / LIFE, 1)
      const travel = 1 - (1 - k) * (1 - k)
      const s = p.size * Math.sin(Math.min(1, 0.25 + k * 0.75) * Math.PI) * 1.5
      m.makeScale(s, s, s).setPosition(p.x + p.vx * travel * 0.5, p.y + p.vy * travel * 0.5, p.z)
      mesh.setMatrixAt(live++, m)
    }
    mesh.count = live
    mesh.visible = live > 0
    if (live) mesh.instanceMatrix.needsUpdate = true
  })

  return (
    <instancedMesh ref={ref} args={[undefined, undefined, COUNT]} frustumCulled={false} visible={false}>
      <sphereGeometry args={[1, 8, 6]} />
      <meshBasicMaterial color="#ffffff" transparent opacity={0.85} depthWrite={false} />
    </instancedMesh>
  )
}
