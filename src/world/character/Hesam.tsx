// The live character: model + animator + pointer wiring. Reads the director's driver,
// tracks the pointer with head and eyes, and reacts to clicks and hovers.

import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { Plane, Raycaster, Vector2, Vector3, type Group } from 'three'
import Character from './Character'
import { CharacterAnimator } from './animator'
import { driver } from './driver'
import { conductor, onWorldEvent } from '../conductor/conductor'
import { screenFeet, screenHead } from '../framing'
import { snapScale } from '../fx/snap'

const pointer = { x: 0, y: 0, moved: false, inside: false, time: 0 }
const ndc = new Vector2()
const raycaster = new Raycaster()
const lookPlane = new Plane(new Vector3(0, 0, 1), 0)
const hit = new Vector3()
const headPos = new Vector3()
const feetPos = new Vector3()

function toNdc(x: number, y: number) {
  return ndc.set((x / window.innerWidth) * 2 - 1, -(y / window.innerHeight) * 2 + 1)
}

export default function Hesam() {
  const root = useRef<Group>(null)
  const animator = useRef<CharacterAnimator | null>(null)
  const camera = useThree((s) => s.camera)
  const [outfit, setOutfit] = useState(driver.outfit)

  useLayoutEffect(() => {
    if (root.current) animator.current = new CharacterAnimator(root.current)
    if (import.meta.env.DEV) (window as unknown as { __anim: unknown }).__anim = animator.current
  }, [])

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      pointer.x = e.clientX
      pointer.y = e.clientY
      pointer.moved = true
      pointer.inside = true
      pointer.time = performance.now()
    }
    const onLeave = () => {
      pointer.inside = false
    }
    window.addEventListener('pointermove', onMove, { passive: true })
    document.documentElement.addEventListener('pointerleave', onLeave)
    const off = onWorldEvent((e) => {
      const anim = animator.current
      if (!anim) return
      if (e.type === 'jump') {
        if (driver.arc < 0 && driver.interactive) anim.trigger('hop')
        return
      }
      if (e.type === 'pointer-click') {
        raycaster.setFromCamera(toNdc(e.x, e.y), camera)
        const onCharacter = driver.interactive && raycaster.intersectObject(anim.hitProxy, false).length > 0
        if (onCharacter) {
          anim.clickedOn()
        } else {
          lookPlane.constant = -(driver.position.z + 1.6)
          if (raycaster.ray.intersectPlane(lookPlane, hit)) anim.clickedAway(hit, driver.arc < 0 && driver.interactive)
        }
      }
    })
    return () => {
      window.removeEventListener('pointermove', onMove)
      document.documentElement.removeEventListener('pointerleave', onLeave)
      off()
    }
  }, [camera])

  useFrame((state, delta) => {
    const anim = animator.current
    const group = root.current
    if (!anim || !group) return
    const dt = Math.min(delta, 1 / 30)

    if (driver.outfit !== outfit) setOutfit(driver.outfit)

    // Pointer -> look target on a plane just in front of the character (title screen only;
    // elsewhere his head stays with his body, so there is nothing to aim).
    if (pointer.inside) {
      raycaster.setFromCamera(toNdc(pointer.x, pointer.y), state.camera)
      if (driver.look > 0) {
        lookPlane.constant = -(driver.position.z + 1.6)
        if (raycaster.ray.intersectPlane(lookPlane, hit)) anim.setPointerTarget(hit)
      }
      const hovering = raycaster.intersectObject(anim.hitProxy, false).length > 0
      anim.setHover(hovering, driver.interactive)
      if (pointer.moved) {
        anim.pointerActivity()
        pointer.moved = false
      }
    } else {
      // No pointer (touch, or it left the window): look gently toward the camera.
      hit.set(state.camera.position.x, state.camera.position.y - 0.5, driver.position.z + 1.6)
      anim.setPointerTarget(hit)
    }

    // Dev freeze converges all damping in one frame so screenshots show the exact pose.
    anim.update(conductor.freeze ? 0.5 : dt, group, driver, state.camera)
    // Teleport: he pops, shrinks into dust and re-forms at the destination.
    const snap = snapScale()
    group.scale.multiplyScalar(Math.max(snap, 0.0001))
    group.visible = snap > 0.01

    // Publish the head's screen position for DOM speech bubbles.
    anim.headPosition(headPos)
    headPos.y += 0.35 * driver.scale
    headPos.project(state.camera)
    screenHead.x = (headPos.x * 0.5 + 0.5) * state.size.width
    screenHead.y = (-headPos.y * 0.5 + 0.5) * state.size.height
    screenHead.visible = headPos.z < 1
    feetPos.copy(driver.position).project(state.camera)
    screenFeet.x = (feetPos.x * 0.5 + 0.5) * state.size.width
    screenFeet.y = (-feetPos.y * 0.5 + 0.5) * state.size.height
    screenFeet.visible = group.visible && feetPos.z < 1
  }, -2)

  return <Character ref={root} outfit={outfit} />
}
