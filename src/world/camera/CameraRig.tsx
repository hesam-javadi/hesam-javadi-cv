import { useEffect, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { MathUtils, Vector3, type PerspectiveCamera } from 'three'
import { driver } from '../character/driver'
import { CHARACTER_HEIGHT, GAME_SCALE, cameraTarget, copyFraming, makeFraming } from '../framing'
import { world } from '../state'
import { conductor, onWorldEvent } from '../conductor/conductor'

const center = new Vector3()
/** The menu row along the top of the screen, with a little air (CSS px). */
const MENU = 84

/**
 * Places the camera so the framing's focus point lands at its NDC position with the
 * requested visible height. Follows the director's target with damping; reduced motion snaps.
 */
export default function CameraRig() {
  const current = useRef(makeFraming())
  const initialized = useRef(false)
  const dip = useRef(0)
  // A teleport is a cut, not a pan: re-frame instantly at the destination.
  useEffect(
    () =>
      onWorldEvent((e) => {
        if (e.type === 'teleported') initialized.current = false
        // A landing presses the view down a touch, more from higher up.
        if (e.type === 'land') dip.current = -Math.min(0.09, 0.03 + e.height * 0.03)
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

    // The follow is soft, and a long drop or a fast flight could outrun it. In scene changes he
    // is never let further out than these margins; only the title's fall (which frames itself)
    // and the dive into the monitor (he vanishes and is printed elsewhere) are left alone.
    const scene = world.transitionId
    if (scene && scene !== 'stretchFall' && scene !== 'monitorPrint') {
      const reachY = (c.view / 2) * 0.5
      const reachX = (c.view / 2) * (state.size.width / Math.max(1, state.size.height)) * 0.5
      const offY = driver.position.y + CHARACTER_HEIGHT * GAME_SCALE * 0.5 - (c.focus.y - (c.ndcY * c.view) / 2)
      const offX = driver.position.x - (c.focus.x - (c.ndcX * c.view * state.size.width) / Math.max(1, state.size.height) / 2)
      c.focus.y += offY - MathUtils.clamp(offY, -reachY, reachY)
      c.focus.x += offX - MathUtils.clamp(offX, -reachX, reachX)
    }

    // A high jump lifts the view with him rather than taking his face behind the menu.
    if (!scene && world.zoneId !== 'hero') {
      const head = driver.position.y + CHARACTER_HEIGHT * GAME_SCALE
      const top = c.focus.y + (c.view / 2) * (1 - (2 * MENU) / Math.max(1, state.size.height) - c.ndcY)
      c.focus.y += Math.max(0, head - top)
    }

    dip.current = conductor.reducedMotion ? 0 : MathUtils.damp(dip.current, 0, 9, dt)

    const camera = state.camera as PerspectiveCamera
    const aspect = state.size.width / Math.max(1, state.size.height)
    const half = c.view / 2
    const fovRad = MathUtils.degToRad(c.fov)
    const dist = half / Math.tan(fovRad / 2)
    center.set(c.focus.x - c.ndcX * half * aspect, c.focus.y - c.ndcY * half + dip.current, c.focus.z)
    camera.fov = c.fov
    camera.position.set(center.x, center.y + Math.sin(c.tilt) * dist, center.z + Math.cos(c.tilt) * dist)
    camera.lookAt(center)
    camera.updateProjectionMatrix()
  }, -1)

  return null
}
