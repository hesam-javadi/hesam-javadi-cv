import { useEffect, useRef, useState, type RefObject } from 'react'
import { Canvas, advance, useFrame } from '@react-three/fiber'
import { PerformanceMonitor } from '@react-three/drei'
import { MathUtils, type AmbientLight, type DirectionalLight, type HemisphereLight, type Mesh } from 'three'
import { direct, world } from './director'
import { conductor, onFrame, step } from './conductor/conductor'
import { driver } from './character/driver'
import { heroAnchor } from './framing'
import CameraRig from './camera/CameraRig'
import Hesam from './character/Hesam'
import Zones from './zones/Zones'
import { OutlineContext } from './character/toon'
import SpeedLines from './fx/SpeedLines'
import SnapFx from './fx/SnapFx'
import { snapScale } from './fx/snap'
import s from './Stage.module.css'

/** Runs the director first each frame, and paints the sky gradient behind the canvas. */
function Director({ wrap }: { wrap: RefObject<HTMLDivElement | null> }) {
  const last = useRef('')
  useFrame((state, delta) => {
    if (import.meta.env.DEV) Object.assign(window, { __scene: state.scene, __gl: state.gl })
    direct(Math.min(delta, 1 / 30))
    const el = wrap.current
    if (!el) return
    const key = world.skyTop.getHexString() + world.skyBottom.getHexString()
    if (key !== last.current) {
      el.style.setProperty('--sky-top', `#${world.skyTop.getHexString()}`)
      el.style.setProperty('--sky-bottom', `#${world.skyBottom.getHexString()}`)
      last.current = key
    }
  }, -3)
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

const coarse = typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches
const MAX_DPR = coarse ? 1.5 : 1.75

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

export default function Stage() {
  const wrap = useRef<HTMLDivElement>(null)
  // Quality governor: drop the pixel ratio first when frames run long, recover when smooth.
  const [dpr, setDpr] = useState(MAX_DPR)
  const [propOutlines, setPropOutlines] = useState(!coarse)
  useHeroAnchor()
  return (
    <div ref={wrap} className={s.stage} aria-hidden="true">
      <Canvas
        flat
        dpr={[1, dpr]}
        gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
        camera={{ fov: 30, near: 0.1, far: 400, position: [0, 17, 12] }}
      >
        <PerformanceMonitor
          onDecline={() => {
            setDpr(1)
            setPropOutlines(false)
          }}
          onIncline={() => setDpr(MAX_DPR)}
          flipflops={3}
          onFallback={() => {
            setDpr(1)
            setPropOutlines(false)
          }}
        />
        <Director wrap={wrap} />
        <CameraRig />
        <Lights />
        <Hesam />
        <ContactShadow />
        <OutlineContext.Provider value={propOutlines}>
          <Zones />
        </OutlineContext.Provider>
        <SpeedLines />
        <SnapFx />
      </Canvas>
    </div>
  )
}
