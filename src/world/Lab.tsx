// Dev-only character lab: /#lab?outfit=classic&yaw=20&pose=idle&expr=smile&walk=0
// Face close-up: /#lab?view=0.9&fy=1.78&yaw=0&look=0
// Head against a photo, orthographic: /#lab?ortho=1&yaw=0&look=0 (1 unit of height = the canvas height);
// add &clay to see the shapes alone
// Renders the character big on a neutral backdrop so the model and poses can be judged.

import { Canvas, useFrame } from '@react-three/fiber'
import { useLayoutEffect, useRef } from 'react'
import { Mesh, MeshToonMaterial, type Group, type OrthographicCamera } from 'three'
import { toonRamp } from './character/toon'
import { driver, type ExpressionId } from './character/driver'
import Hesam from './character/Hesam'
import Character from './character/Character'
import { outfits } from './character/outfits'
import CameraRig from './camera/CameraRig'
import { cameraTarget } from './framing'
import type { OutfitId } from './conductor/timeline'
import type { SpecialPose } from './character/pose'
import InkViewport from './character/InkViewport'

function params() {
  const q = new URLSearchParams(window.location.hash.split('?')[1] ?? '')
  return {
    outfit: (q.get('outfit') ?? 'classic') as OutfitId,
    yaw: Number(q.get('yaw') ?? 15),
    pose: q.get('pose') as SpecialPose | null,
    expr: q.get('expr') as ExpressionId | null,
    walk: Number(q.get('walk') ?? 0),
    arc: Number(q.get('arc') ?? -1),
    view: Number(q.get('view') ?? 2.7),
    /** Focus height: 1.05 frames the body, about 1.78 the face (with view=0.9). */
    fy: Number(q.get('fy') ?? 1.05),
    stretch: Number(q.get('stretch') ?? 1),
    look: Number(q.get('look') ?? 1),
    lineup: q.has('lineup'),
    react: q.get('react'),
    rt: Number(q.get('rt') ?? 0.5),
    /** Clay review: every colour and painted feature replaced by plain grey, outlines kept. */
    clay: q.has('clay'),
    /** Orthographic review: the height in world units the canvas shows, centred on `oy`. */
    ortho: Number(q.get('ortho') ?? 0),
    oy: Number(q.get('oy') ?? 1.645),
  }
}

/**
 * The character in his rest pose (no animator), turned by `yaw`, with the neutral expression's
 * lids and mouth: nothing moves between captures.
 */
function StillCharacter() {
  const ref = useRef<Group>(null)
  useFrame(() => {
    const root = ref.current
    if (!root) return
    root.rotation.y = (params().yaw * Math.PI) / 180
    root.getObjectByName('mouthSmile')?.scale.set(0.8875, 0.645, 1)
    root.getObjectByName('eyeL')?.scale.set(1, 0.928, 1)
    root.getObjectByName('eyeR')?.scale.set(1, 0.928, 1)
  })
  useLayoutEffect(() => {
    if (!params().clay || !ref.current) return
    const clay = new MeshToonMaterial({ color: '#c9c4bd', gradientMap: toonRamp })
    ref.current.traverse((o) => {
      if (!(o instanceof Mesh) || !o.material.visible) return
      if (o.material instanceof MeshToonMaterial || o.material.type === 'MeshBasicMaterial') o.material = clay
    })
  }, [])
  return (
    <group ref={ref}>
      <Character outfit={params().outfit} />
    </group>
  )
}

/** A fixed orthographic camera on the head, so renders can be laid over a photo at one scale. */
function OrthoRig() {
  useFrame(({ camera, size }) => {
    const p = params()
    const cam = camera as OrthographicCamera
    cam.zoom = size.height / p.ortho
    cam.position.set(0, p.oy, 10)
    cam.lookAt(0, p.oy, 0)
    cam.updateProjectionMatrix()
  })
  return null
}

function LabDirector() {
  useFrame((state, dt) => {
    // Read every frame, so changing the URL hash re-poses the lab without a reload.
    const p = params()
    Object.assign(window as unknown as Record<string, unknown>, { __scene: state.scene, __gl: state.gl, __camera: state.camera })
    driver.position.set(0, 0, 0)
    driver.outfit = p.outfit
    driver.yaw = (p.yaw * Math.PI) / 180
    driver.snapYaw = true
    driver.scale = 1
    driver.special = p.pose
    driver.specialWeight = p.pose ? 1 : 0
    driver.expression = p.expr
    driver.speed = p.walk
    driver.distance += p.walk * dt
    driver.arc = p.arc
    driver.legStretch = p.stretch
    driver.armStretch = 1 + (p.stretch - 1) * 0.3
    driver.look = p.look
    driver.interactive = true
    cameraTarget.focus.set(0, p.fy, 0)
    cameraTarget.view = p.view
    cameraTarget.ndcX = 0
    cameraTarget.ndcY = 0
    cameraTarget.fov = 30
    cameraTarget.tilt = 0.04
    // Pin a pointer reaction at a fixed moment so it can be inspected: &react=glasses&rt=0.6
    const anim = (window as unknown as { __anim?: { time: number; reaction: unknown } }).__anim
    if (p.react && anim) anim.reaction = { id: p.react, start: anim.time - p.rt }
  }, -3)
  return null
}

function Lineup({ yaw }: { yaw: number }) {
  const ids = Object.keys(outfits) as OutfitId[]
  return (
    <>
      {ids.map((id, i) => (
        <Character key={id} outfit={id} position={[(i - (ids.length - 1) / 2) * 1.15, 0, 0]} rotation={[0, (yaw * Math.PI) / 180, 0]} />
      ))}
    </>
  )
}

export default function Lab() {
  const p = params()
  if (p.lineup) {
    return (
      <div style={{ position: 'fixed', inset: 0, background: '#eef2f8' }}>
        <Canvas flat dpr={[1, 2]} gl={{ antialias: true }} camera={{ fov: 30, position: [0, 1.6, 15.5] }} onCreated={({ camera }) => camera.lookAt(0, 1, 0)}>
          <InkViewport />
          <hemisphereLight args={['#ffffff', '#c7d5ea', 1.5]} />
          <directionalLight position={[-4, 9, 7]} intensity={2.1} />
          <ambientLight intensity={0.35} />
          <Lineup yaw={p.yaw} />
        </Canvas>
      </div>
    )
  }
  return (
    <div style={{ position: 'fixed', inset: 0, background: '#eef2f8' }}>
      <Canvas flat dpr={[1, 2]} gl={{ antialias: true }} orthographic={p.ortho > 0} camera={p.ortho > 0 ? { position: [0, p.oy, 10] } : { fov: 30, position: [0, 1, 8] }}>
        <InkViewport />
        <LabDirector />
        {p.ortho > 0 ? <OrthoRig /> : <CameraRig />}
        <hemisphereLight args={['#ffffff', '#c7d5ea', 1.5]} />
        <directionalLight position={[-4, 9, 7]} intensity={2.1} />
        <ambientLight intensity={0.35} />
        {p.ortho > 0 ? <StillCharacter /> : <Hesam />}
      </Canvas>
    </div>
  )
}
