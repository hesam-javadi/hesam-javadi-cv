// Contact: a rooftop at golden hour. A finish flag, string lights, a water tower and a
// skyline at sunset; fireworks launch wherever you click (and on their own when he arrives).

import { useEffect, useMemo, useRef } from 'react'
import { useThree } from '@react-three/fiber'
import { Color, Plane, Raycaster, Vector2, Vector3, type Group, type InstancedMesh, Matrix4 } from 'three'
import { zones } from '../conductor/timeline'
import { emit, onWorldEvent } from '../events'
import { OUTLINE } from '../character/toon'
import { world } from '../state'
import { Block, Part } from './kit'
import { useZoneFrame } from './slot'

const ORIGIN = zones.contact.origin
const TILE = '#ecd2bf'
const DUSK = '#5b4a7a'

function Roof() {
  return (
    <group>
      <Block size={[18, 0.6, 6.4]} radius={0.12} color={TILE} position={[5, -0.3, -1.6]} />
      {Array.from({ length: 18 }, (_, i) => (
        <mesh key={i} position={[-4 + i, 0.004, -1.6]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.025, 6.2]} />
          <meshBasicMaterial color="#d8b9a3" />
        </mesh>
      ))}
      <Block size={[18, 0.6, 0.4]} radius={0.08} color="#d6b39b" position={[5, 0.3, -4.6]} />
      <Block size={[18.2, 0.12, 0.2]} radius={0.04} color="#b98f74" position={[5, 0.02, 1.62]} outline={0} />
      {/* The building under the roof, set back so the paper plane still flies in front of it.
          Portrait screens frame low enough to see it; without it the skyline showed through. */}
      <Block size={[17.4, 9, 4]} radius={0.1} color="#d9a58a" position={[5, -5.1, -2.6]} />
      {Array.from({ length: 12 }, (_, i) => (
        <mesh key={i} position={[-2.5 + (i % 6) * 3, i < 6 ? -2.2 : -4.8, -0.58]}>
          <planeGeometry args={[0.9, 1.15]} />
          <meshBasicMaterial color={i % 4 === 1 ? '#ffd98a' : '#6a5785'} />
        </mesh>
      ))}
    </group>
  )
}

function WaterTower() {
  return (
    <group position={[11.6, 0, -3.4]}>
      {[[-0.6, -0.5], [0.6, -0.5], [-0.6, 0.5], [0.6, 0.5]].map(([x, z], i) => (
        <Part key={i} color="#8a6a4a" position={[x, 1.0, z]} outline={OUTLINE.small}>
          <cylinderGeometry args={[0.07, 0.07, 2.0, 6]} />
        </Part>
      ))}
      <Part color="#b9855a" position={[0, 2.8, 0]} outline={OUTLINE.prop}>
        <cylinderGeometry args={[1.0, 1.0, 1.7, 20]} />
      </Part>
      {[2.3, 3.3].map((y) => (
        <Part key={y} color="#6b4a32" position={[0, y, 0]} outline={0}>
          <cylinderGeometry args={[1.02, 1.02, 0.08, 20]} />
        </Part>
      ))}
      <Part color="#6b4a32" position={[0, 3.95, 0]} outline={OUTLINE.prop}>
        <coneGeometry args={[1.1, 0.6, 20]} />
      </Part>
    </group>
  )
}

function StringLights() {
  const bulbs = useMemo(() => {
    const out: [number, number, number][] = []
    for (let i = 0; i <= 14; i++) {
      const x = -1 + i * 0.75
      const sag = Math.sin((i / 14) * Math.PI) * 0.6
      out.push([x, 3.3 - sag, -1.9])
    }
    return out
  }, [])
  return (
    <group>
      {bulbs.map((p, i) => (
        <mesh key={i} position={p}>
          <sphereGeometry args={[0.08, 10, 8]} />
          <meshBasicMaterial color={i % 3 === 0 ? '#ffd38a' : i % 3 === 1 ? '#fff1c9' : '#ffb27a'} />
        </mesh>
      ))}
      {[-1.2, 10].map((x) => (
        <Part key={x} color="#3a3048" position={[x, 1.7, -1.9]} outline={OUTLINE.small}>
          <cylinderGeometry args={[0.04, 0.05, 3.4, 6]} />
        </Part>
      ))}
    </group>
  )
}

function FinishFlag() {
  const flag = useRef<Group>(null)
  useZoneFrame((state) => {
    if (!flag.current) return
    flag.current.rotation.y = Math.sin(state.clock.elapsedTime * 2.4) * 0.18
    flag.current.rotation.z = Math.sin(state.clock.elapsedTime * 1.7) * 0.04
  })
  const cells = useMemo(() => {
    const out: { x: number; y: number; dark: boolean }[] = []
    for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) out.push({ x: c * 0.24 + 0.12, y: -r * 0.24 - 0.12, dark: (r + c) % 2 === 0 })
    return out
  }, [])
  return (
    <group position={[7.6, 0, -0.9]}>
      <Part color="#e9eef3" position={[0, 1.5, 0]} outline={OUTLINE.small}>
        <cylinderGeometry args={[0.05, 0.06, 3.0, 8]} />
      </Part>
      <Part color="#ffc93c" position={[0, 3.04, 0]} outline={OUTLINE.small}>
        <sphereGeometry args={[0.09, 10, 8]} />
      </Part>
      <group ref={flag} position={[0.04, 2.92, 0]}>
        {cells.map((c, i) => (
          <mesh key={i} position={[c.x, c.y, 0]}>
            <boxGeometry args={[0.24, 0.24, 0.02]} />
            <meshBasicMaterial color={c.dark ? '#1c1f26' : '#ffffff'} />
          </mesh>
        ))}
      </group>
    </group>
  )
}

function Skyline() {
  const ref = useRef<InstancedMesh>(null)
  const buildings = useMemo(
    () =>
      Array.from({ length: 16 }, (_, i) => ({
        x: -14 + i * 2.6 + ((i * 31) % 5) * 0.3,
        h: 4 + ((i * 47) % 9) * 0.9,
        w: 1.8 + ((i * 17) % 4) * 0.3,
      })),
    [],
  )
  const windows = useMemo(() => {
    const out: [number, number][] = []
    buildings.forEach((b, bi) => {
      for (let r = 0; r < Math.floor(b.h / 0.9); r++)
        for (let c = 0; c < 2; c++) if ((bi * 7 + r * 3 + c) % 3 !== 0) out.push([b.x - b.w / 4 + c * (b.w / 2), 0.7 + r * 0.9])
    })
    return out
  }, [buildings])
  useEffect(() => {
    const mesh = ref.current
    if (!mesh) return
    const m = new Matrix4()
    windows.forEach(([x, y], i) => {
      m.makeTranslation(x, y, 0.3)
      mesh.setMatrixAt(i, m)
    })
    mesh.instanceMatrix.needsUpdate = true
  }, [windows])
  return (
    <group position={[5, -6, -26]}>
      <mesh position={[3, 9, -14]}>
        <circleGeometry args={[4.5, 40]} />
        <meshBasicMaterial color="#ffe0a6" />
      </mesh>
      {buildings.map((b, i) => (
        <mesh key={i} position={[b.x, b.h / 2, 0]}>
          <boxGeometry args={[b.w, b.h, 0.5]} />
          <meshBasicMaterial color={i % 2 ? DUSK : '#6a5888'} />
        </mesh>
      ))}
      <instancedMesh ref={ref} args={[undefined, undefined, windows.length]}>
        <planeGeometry args={[0.3, 0.4]} />
        <meshBasicMaterial color="#ffd38a" />
      </instancedMesh>
    </group>
  )
}

function Plants() {
  return (
    <group>
      {[[-0.8, -2.6], [5.2, -3.2]].map(([x, z], i) => (
        <group key={i} position={[x, 0, z]}>
          <Part color="#c96f4a" position={[0, 0.3, 0]} outline={OUTLINE.small}>
            <cylinderGeometry args={[0.32, 0.25, 0.6, 14]} />
          </Part>
          {[0, 1, 2].map((k) => (
            <Part key={k} color="#4f9d5b" position={[(k - 1) * 0.18, 0.8 + (k % 2) * 0.15, 0]} scale={[0.7, 1.2, 0.7]} outline={OUTLINE.small}>
              <sphereGeometry args={[0.24, 12, 10]} />
            </Part>
          ))}
        </group>
      ))}
      {/* bench */}
      <group position={[2.4, 0, -3.0]}>
        <Block size={[2.0, 0.12, 0.6]} radius={0.04} color="#8a6a4a" position={[0, 0.5, 0]} />
        <Block size={[2.0, 0.5, 0.1]} radius={0.03} color="#8a6a4a" position={[0, 0.85, -0.28]} />
        {[-0.85, 0.85].map((x) => (
          <Block key={x} size={[0.1, 0.5, 0.5]} radius={0.02} color="#3a3048" position={[x, 0.25, 0]} />
        ))}
      </group>
    </group>
  )
}

const BURST = 26
const scratchMatrix = new Matrix4()
const scratchPoint = new Vector3()
interface Burst {
  origin: Vector3
  start: number
  color: Color
}

/** Fireworks: click anywhere in the sky; a few also go off when he arrives. */
function Fireworks() {
  const ref = useRef<InstancedMesh>(null)
  const bursts = useRef<Burst[]>([])
  const lastAuto = useRef(0)
  const camera = useThree((s) => s.camera)
  const clock = useThree((s) => s.clock)
  const palette = useMemo(() => ['#ffd38a', '#ff8fa3', '#9ad8ff', '#c9a7ff', '#ffffff'].map((c) => new Color(c)), [])
  const dirs = useMemo(
    () =>
      Array.from({ length: BURST }, (_, i) => {
        const a = (i / BURST) * Math.PI * 2
        const r = 0.7 + ((i * 37) % 10) / 30
        return new Vector3(Math.cos(a) * r, Math.sin(a) * r, ((i * 13) % 7) / 20 - 0.15)
      }),
    [],
  )
  useEffect(() => {
    const ray = new Raycaster()
    const plane = new Plane(new Vector3(0, 0, 1), 6)
    const hit = new Vector3()
    return onWorldEvent((e) => {
      if (e.type === 'finish') {
        // A volley for reaching the flag, low enough to clear the top bar.
        for (let i = 0; i < 5; i++) {
          bursts.current.push({
            origin: new Vector3(ORIGIN[0] + 4.6 + ((i * 3) % 5) * 1.5, ORIGIN[1] + 3.5 + (i % 3) * 0.6, -5),
            start: clock.elapsedTime + i * 0.22,
            color: palette[i % palette.length],
          })
        }
        while (bursts.current.length > 6) bursts.current.shift()
        emit({ type: 'firework', auto: true })
        lastAuto.current = clock.elapsedTime + 1.5
        return
      }
      if (e.type !== 'pointer-click' || world.zoneId !== 'contact') return
      ray.setFromCamera(new Vector2((e.x / window.innerWidth) * 2 - 1, -(e.y / window.innerHeight) * 2 + 1), camera)
      if (!ray.ray.intersectPlane(plane, hit)) return
      bursts.current.push({ origin: hit.clone(), start: clock.elapsedTime, color: palette[bursts.current.length % palette.length] })
      emit({ type: 'firework', auto: false })
      if (bursts.current.length > 6) bursts.current.shift()
    })
  }, [camera, clock, palette])
  useZoneFrame((state) => {
    const mesh = ref.current
    if (!mesh) return
    const now = state.clock.elapsedTime
    if (world.zoneId === 'contact' && world.local > 0.7 && now - lastAuto.current > 2.4) {
      lastAuto.current = now
      const i = Math.floor(now) % 3
      bursts.current.push({
        origin: new Vector3(ORIGIN[0] + 4.5 + i * 3, ORIGIN[1] + 3.6 + (i % 2) * 0.9, -6),
        start: now,
        color: palette[(i + 1) % palette.length],
      })
      emit({ type: 'firework', auto: true })
      if (bursts.current.length > 6) bursts.current.shift()
    }
    let n = 0
    for (const b of bursts.current) {
      const age = now - b.start
      if (age < 0 || age > 1.6) continue
      const spread = 1 - Math.pow(1 - Math.min(age / 0.9, 1), 3)
      const size = Math.max(0.001, (1 - age / 1.6) * 0.12)
      for (const d of dirs) {
        if (n >= mesh.count) break
        scratchPoint.copy(b.origin).addScaledVector(d, spread * 1.8)
        scratchPoint.y -= age * age * 0.6
        scratchMatrix.makeScale(size, size, size).setPosition(scratchPoint)
        mesh.setMatrixAt(n, scratchMatrix)
        mesh.setColorAt(n, b.color)
        n++
      }
    }
    for (let i = n; i < mesh.count; i++) {
      scratchMatrix.makeScale(0.0001, 0.0001, 0.0001)
      mesh.setMatrixAt(i, scratchMatrix)
    }
    mesh.instanceMatrix.needsUpdate = true
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
  })
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, BURST * 6]} frustumCulled={false}>
      <sphereGeometry args={[1, 8, 6]} />
      <meshBasicMaterial />
    </instancedMesh>
  )
}

export default function Contact() {
  return (
    <group>
      <group position={[ORIGIN[0], ORIGIN[1], 0]}>
        <Roof />
        <WaterTower />
        <StringLights />
        <FinishFlag />
        <Plants />
        <Skyline />
        <Part color="#c9ced8" position={[0.4, 1.6, -3.8]} outline={OUTLINE.small}>
          <cylinderGeometry args={[0.04, 0.06, 3.2, 6]} />
        </Part>
        <Part color="#ff5c5c" position={[0.4, 3.25, -3.8]} outline={0}>
          <sphereGeometry args={[0.07, 8, 6]} />
        </Part>
      </group>
      <Fireworks />
    </group>
  )
}
