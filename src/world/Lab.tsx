// Dev-only character lab: /#lab?outfit=classic&yaw=20&pose=idle&expr=smile&walk=0
// Renders the character big on a neutral backdrop so the model and poses can be judged.

import { Canvas, useFrame } from '@react-three/fiber'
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
    stretch: Number(q.get('stretch') ?? 1),
    look: Number(q.get('look') ?? 1),
    lineup: q.has('lineup'),
    react: q.get('react'),
    rt: Number(q.get('rt') ?? 0.5),
  }
}

function LabDirector() {
  const p = params()
  useFrame((state, dt) => {
    ;(window as unknown as { __scene: unknown }).__scene = state.scene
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
    cameraTarget.focus.set(0, 1.05, 0)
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
      <Canvas flat dpr={[1, 2]} gl={{ antialias: true }} camera={{ fov: 30, position: [0, 1, 8] }}>
        <InkViewport />
        <LabDirector />
        <CameraRig />
        <hemisphereLight args={['#ffffff', '#c7d5ea', 1.5]} />
        <directionalLight position={[-4, 9, 7]} intensity={2.1} />
        <ambientLight intensity={0.35} />
        <Hesam />
      </Canvas>
    </div>
  )
}
