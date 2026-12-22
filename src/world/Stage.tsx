import { useEffect, useRef, useState } from 'react'
import { Canvas, advance, useFrame, useThree } from '@react-three/fiber'
import { MathUtils, WebGLRenderer, type AmbientLight, type DirectionalLight, type HemisphereLight, type Mesh } from 'three'
import { direct, world } from './director'
import { conductor, onFrame, setWorldReady, step } from './conductor/conductor'
import { driver } from './character/driver'
import { heroAnchor } from './framing'
import CameraRig from './camera/CameraRig'
import Hesam from './character/Hesam'
import Zones from './zones/Zones'
import { OutlineContext } from './character/toon'
import InkViewport from './character/InkViewport'
import SpeedLines from './fx/SpeedLines'
import SnapFx from './fx/SnapFx'
import DustPuffs from './fx/DustPuffs'
import { snapScale } from './fx/snap'
import QualityGovernor from './QualityGovernor'
import { qualityLevels, startLevel } from './quality'
import { deviceProfile } from './device'
import Sky from './Sky'
import s from './Stage.module.css'

/**
 * Runs the director first each frame. The canvas is opaque, so it stays invisible until it
 * has drawn a couple of frames (the stage's CSS sky shows meanwhile), then fades in.
 */
function Director() {
  const frames = useRef(0)
  useFrame((state, delta) => {
    if (import.meta.env.DEV) Object.assign(window, { __scene: state.scene, __gl: state.gl })
    direct(Math.min(delta, 1 / 30))
    if (frames.current < 3 && ++frames.current === 3) {
      state.gl.domElement.dataset.ready = 'true'
      setWorldReady(true)
    }
  }, -3)
  useEffect(() => () => setWorldReady(false), [])
  return null
}

/** Soft contact shadow that shrinks as the character rises above the ground. */
function ContactShadow() {
  const ref = useRef<Mesh>(null)
  useFrame(() => {
    const m = ref.current
    if (!m) return
    const ground = world.ground
    if (Number.isNaN(ground)) {
      m.visible = false
      return
    }
    const height = Math.max(0, driver.position.y - ground)
    const k = MathUtils.clamp(1 - height / 2.4, 0.25, 1)
    m.visible = true
    m.position.set(driver.position.x, ground + 0.012, driver.position.z)
    m.scale.setScalar(k * driver.scale * snapScale())
    ;(m.material as { opacity: number }).opacity = 0.22 * k
  })
  return (
    <mesh ref={ref} rotation={[-Math.PI / 2, 0, 0]} renderOrder={1}>
      <circleGeometry args={[0.42, 32]} />
      <meshBasicMaterial color="#1b2a44" transparent opacity={0.22} depthWrite={false} />
    </mesh>
  )
}

/** Scene lights that ease toward the zone's light level (the engine room is dim). */
function Lights() {
  const hemi = useRef<HemisphereLight>(null)
  const key = useRef<DirectionalLight>(null)
  const amb = useRef<AmbientLight>(null)
  const level = useRef(1)
  useFrame((_, delta) => {
    level.current = MathUtils.damp(level.current, world.light, 3, Math.min(delta, 1 / 30))
    const l = level.current
    if (hemi.current) hemi.current.intensity = 1.5 * l
    if (key.current) key.current.intensity = 2.1 * (0.4 + l * 0.6)
    if (amb.current) amb.current.intensity = 0.35 * l
  })
  return (
    <>
      <hemisphereLight ref={hemi} args={['#ffffff', '#c7d5ea', 1.5]} />
      <directionalLight ref={key} position={[-4, 9, 7]} intensity={2.1} />
      <ambientLight ref={amb} intensity={0.35} />
    </>
  )
}

function useHeroAnchor() {
  useEffect(() => {
    // Only trust the measurement on the title screen at rest (before the stretch pulls the
    // name). A resize elsewhere marks it stale, and the next return to the title re-measures.
    const atRest = () => conductor.smooth < 0.01
    let stale = false
    const measure = () => {
      const el = [...document.querySelectorAll<HTMLElement>('[data-anchor="stand"]')].find((m) => m.offsetParent !== null)
      if (!el) return
      if (!atRest()) {
        stale = true
        return
      }
      const r = el.getBoundingClientRect()
      heroAnchor.x = r.left
      heroAnchor.y = r.top
      heroAnchor.ready = true
      stale = false
    }
    measure()
    document.fonts?.ready.then(measure)
    const ro = new ResizeObserver(measure)
    ro.observe(document.documentElement)
    window.addEventListener('resize', measure)
    const off = onFrame(() => {
      if (stale && atRest()) measure()
    })
    return () => {
      ro.disconnect()
      window.removeEventListener('resize', measure)
      off()
    }
  }, [])
}


// Dev aid: window.__advance(n) runs n conductor + render frames synchronously, so the page
// can be inspected even when the browser throttles animation frames (hidden or background tab).
if (import.meta.env.DEV) {
  let clock = 0
  Object.assign(window, {
    __advance: (n = 30) => {
      clock = Math.max(clock, performance.now())
      for (let i = 0; i < n; i++) {
        clock += 1000 / 60
        step(clock)
        advance(clock)
      }
    },
  })
}

const levels = typeof window === 'undefined' ? [] : qualityLevels()
const firstLevel = typeof window === 'undefined' ? 0 : startLevel(levels)
// Multisampling is the costliest pixel work on very old GPUs; there the outlines' own ink
// carries the edges. Everything else keeps it.
const antialias = typeof window === 'undefined' || deviceProfile().tier !== 'low'

/**
 * An opaque drawing buffer (the sky is painted in the scene), so the browser never has to
 * blend the canvas over the page. three.js always asks for an alpha channel itself, so the
 * context is created here.
 */
function createRenderer(defaults: { canvas: unknown }) {
  const canvas = defaults.canvas as HTMLCanvasElement
  const context = canvas.getContext('webgl2', {
    alpha: false,
    antialias,
    depth: true,
    stencil: false,
    premultipliedAlpha: true,
    powerPreference: 'high-performance',
  })
  return new WebGLRenderer({ canvas, context: context ?? undefined, antialias, alpha: false, powerPreference: 'high-performance' })
}

/** How long the browser gets to bring a lost graphics connection back. */
const RESTORE_WITHIN = 4000

/**
 * If the browser drops the graphics connection and does not restore it while the page is in
 * view, this throws, and the boundary around the stage opens the plain resume.
 */
function LostGraphics() {
  const canvas = useThree((state) => state.gl.domElement)
  const [gone, setGone] = useState(false)
  useEffect(() => {
    let lost = false
    let timer = 0
    const wait = () => {
      window.clearTimeout(timer)
      if (lost && document.visibilityState === 'visible') timer = window.setTimeout(() => setGone(true), RESTORE_WITHIN)
    }
    const onLost = () => {
      lost = true
      wait()
    }
    const onRestored = () => {
      lost = false
      wait()
    }
    canvas.addEventListener('webglcontextlost', onLost)
    canvas.addEventListener('webglcontextrestored', onRestored)
    document.addEventListener('visibilitychange', wait)
    return () => {
      window.clearTimeout(timer)
      canvas.removeEventListener('webglcontextlost', onLost)
      canvas.removeEventListener('webglcontextrestored', onRestored)
      document.removeEventListener('visibilitychange', wait)
    }
  }, [canvas])
  if (gone) throw new Error('The graphics connection was lost')
  return null
}

export default function Stage() {
  const [level, setLevel] = useState(firstLevel)
  const quality = levels[level] ?? { dpr: 1, outlines: true }
  useHeroAnchor()
  return (
    <div className={s.stage} aria-hidden="true">
      <Canvas
        flat
        dpr={quality.dpr}
        gl={createRenderer}
        camera={{ fov: 30, near: 0.1, far: 400, position: [0, 17, 12] }}
      >
        <QualityGovernor levels={levels} start={firstLevel} onChange={setLevel} />
        <LostGraphics />
        <InkViewport />
        <Sky />
        <Director />
        <CameraRig />
        <Lights />
        <Hesam />
        <ContactShadow />
        <OutlineContext.Provider value={quality.outlines}>
          <Zones />
        </OutlineContext.Provider>
        <SpeedLines />
        <SnapFx />
        <DustPuffs />
      </Canvas>
    </div>
  )
}
