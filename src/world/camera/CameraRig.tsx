import { useEffect, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { MathUtils, Vector3, type PerspectiveCamera } from 'three'
import { cameraTarget, copyFraming, makeFraming } from '../framing'
import { conductor, onWorldEvent } from '../conductor/conductor'

const center = new Vector3()

/**
 * Places the camera so the framing's focus point lands at its NDC position with the
 * requested visible height. Follows the director's target with damping; reduced motion snaps.
 */
export default function CameraRig() {
  const current = useRef(makeFraming())
  const initialized = useRef(false)
  // A teleport is a cut, not a pan: re-frame instantly at the destination.
  useEffect(
    () =>
      onWorldEvent((e) => {
        if (e.type === 'teleported') initialized.current = false
      }),
    [],
  )

  useFrame((state, delta) => {
    const c = current.current
    const t = cameraTarget
    const dt = Math.min(delta, 1 / 30)
    if (!initialized.current || conductor.reducedMotion || conductor.freeze) {
      copyFraming(c, t)
      initialized.current = true
    } else {
      c.focus.x = MathUtils.damp(c.focus.x, t.focus.x, 6.5, dt)
      c.focus.y = MathUtils.damp(c.focus.y, t.focus.y, 6.5, dt)
      c.focus.z = MathUtils.damp(c.focus.z, t.focus.z, 6.5, dt)
      c.view = MathUtils.damp(c.view, t.view, 5, dt)
      c.ndcX = MathUtils.damp(c.ndcX, t.ndcX, 6, dt)
      c.ndcY = MathUtils.damp(c.ndcY, t.ndcY, 6, dt)
      c.fov = MathUtils.damp(c.fov, t.fov, 5, dt)
      c.tilt = MathUtils.damp(c.tilt, t.tilt, 5, dt)
    }

    const camera = state.camera as PerspectiveCamera
    const aspect = state.size.width / Math.max(1, state.size.height)
    const half = c.view / 2
    const fovRad = MathUtils.degToRad(c.fov)
    const dist = half / Math.tan(fovRad / 2)
    center.set(c.focus.x - c.ndcX * half * aspect, c.focus.y - c.ndcY * half, c.focus.z)
    camera.fov = c.fov
    camera.position.set(center.x, center.y + Math.sin(c.tilt) * dist, center.z + Math.cos(c.tilt) * dist)
    camera.lookAt(center)
    camera.updateProjectionMatrix()
  }, -1)

  return null
}
