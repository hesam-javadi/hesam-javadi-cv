import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Matrix4, Quaternion, Vector3, type InstancedMesh, type MeshBasicMaterial } from 'three'
import { conductor } from '../conductor/conductor'
import { cameraTarget, fx } from '../framing'

const COUNT = 28
const m = new Matrix4()
const q = new Quaternion()
const pos = new Vector3()
const scl = new Vector3()
const zAxis = new Vector3(0, 0, 1)

/** Wind streaks rushing past during falls, flights and fast rides. Strength comes from `fx.speed`. */
export default function SpeedLines() {
  const ref = useRef<InstancedMesh>(null)
  const seeds = useMemo(
    () =>
      Array.from({ length: COUNT }, (_, i) => ({
        x: ((i * 0.618) % 1) * 2 - 1,
        z: i % 3 === 0 ? 1.2 : -1.5 - (i % 4),
        phase: (i * 0.371) % 1,
        len: 0.6 + ((i * 0.53) % 1) * 1.4,
        speed: 0.9 + ((i * 0.29) % 1) * 0.8,
      })),
    [],
  )
  const level = useRef(0)

  useFrame((state, delta) => {
    const mesh = ref.current
    if (!mesh) return
    level.current += ((conductor.reducedMotion ? 0 : fx.speed) - level.current) * Math.min(1, delta * 8)
    const mat = mesh.material as MeshBasicMaterial
    mat.opacity = level.current * 0.32
    mesh.visible = level.current > 0.02
    if (!mesh.visible) return
    const t = state.clock.elapsedTime
    const view = cameraTarget.view
    const width = view * (state.size.width / state.size.height)
    // Streaks travel opposite to the motion, so a falling character sees them rush upward.
    const dx = -fx.dirX
    const dy = -fx.dirY
    const angle = Math.atan2(dy, dx) - Math.PI / 2
    q.setFromAxisAngle(zAxis, angle)
    seeds.forEach((s, i) => {
      const travel = ((t * s.speed * 1.6 + s.phase) % 1) * 2 - 1
      const across = s.x
      // Position in the plane: `across` perpendicular to motion, `travel` along it.
      const px = across * width * 0.6 * Math.abs(dy) + travel * width * 0.6 * dx
      const py = across * view * 0.6 * Math.abs(dx) + travel * view * 0.7 * dy
      pos.set(cameraTarget.focus.x + px, cameraTarget.focus.y + py, s.z)
      scl.set(0.025, s.len * (0.6 + level.current * 0.6), 1)
      m.compose(pos, q, scl)
      mesh.setMatrixAt(i, m)
    })
    mesh.instanceMatrix.needsUpdate = true
  })

  return (
    <instancedMesh ref={ref} args={[undefined, undefined, COUNT]} frustumCulled={false} renderOrder={2}>
      <planeGeometry args={[1, 1]} />
      <meshBasicMaterial color="#1d2b45" transparent opacity={0} depthWrite={false} />
    </instancedMesh>
  )
}
