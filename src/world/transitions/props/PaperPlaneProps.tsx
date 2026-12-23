import { useMemo, useRef } from 'react'
import { BufferGeometry, DoubleSide, Float32BufferAttribute, Vector3, type Group } from 'three'
import { driver } from '../../character/driver'
import { OUTLINE, toonRamp } from '../../character/toon'
import { Ink } from '../../character/primitives'
import { zones } from '../../conductor/timeline'
import { Block, lerp, progressOf, range, smooth } from '../../zones/kit'
import { PAPER_PLANE } from '../layout'
import { flightPoint } from '../paperPlane'
import { useZoneFrame } from '../../zones/slot'

const end = new Vector3(zones.contact.origin[0], zones.contact.origin[1], 0)
const p = new Vector3()
const q = new Vector3()

/** A folded paper plane: two wing triangles and a keel, along +x. */
function usePlaneGeometry() {
  return useMemo(() => {
    const g = new BufferGeometry()
    // nose at +x; wings fold up slightly from the keel
    const v = [
      // left wing
      1.3, 0, 0, -1.1, 0.12, 0.85, -1.1, 0, 0.05,
      // right wing
      1.3, 0, 0, -1.1, 0, -0.05, -1.1, 0.12, -0.85,
      // keel (left)
      1.3, 0, 0, -1.1, 0, 0.05, -1.1, -0.32, 0.0,
      // keel (right)
      1.3, 0, 0, -1.1, -0.32, 0.0, -1.1, 0, -0.05,
    ]
    g.setAttribute('position', new Float32BufferAttribute(v, 3))
    g.computeVertexNormals()
    return g
  }, [])
}

function Plane() {
  const ref = useRef<Group>(null)
  const geometry = usePlaneGeometry()
  useZoneFrame((state) => {
    const g = ref.current
    if (!g) return
    const t = progressOf('paperPlane')
    const fold = smooth(range(t, 0.04, 0.16))
    const fly = range(t, 0.25, 0.88)
    const away = range(t, 0.88, 1)
    g.visible = t > 0.03 && away < 1
    if (!g.visible) return
    if (t < 0.25) {
      // Folds itself up from the page, then waits for him.
      g.position.set(PAPER_PLANE.launchX + 0.8, PAPER_PLANE.floorY + 0.55 + Math.sin(state.clock.elapsedTime * 3) * 0.04, 0)
      g.rotation.set(-0.55, 0, 0)
      g.scale.set(Math.max(0.01, fold), Math.max(0.01, fold), Math.max(0.01, fold))
    } else if (t < 0.88) {
      const k = smooth(fly)
      flightPoint(k, end, p)
      flightPoint(Math.min(1, k + 0.02), end, q)
      g.position.set(p.x, p.y - 0.02, 0)
      // Rolled toward the camera so the wings read as a V, not a sliver.
      g.rotation.set(-0.55 + Math.sin(fly * 9) * 0.08, 0, Math.atan2(q.y - p.y, q.x - p.x), 'ZYX')
      g.scale.setScalar(1)
    } else {
      // Drops him on the roof and sails off.
      flightPoint(1, end, p)
      g.position.set(p.x + away * 6, p.y + away * 2.5, 0)
      g.rotation.set(-0.55, 0, 0.35, 'ZYX')
      g.scale.setScalar(1 - away * 0.6)
    }
  })
  return (
    <group ref={ref} visible={false}>
      <mesh geometry={geometry}>
        <meshToonMaterial color="#fffefa" gradientMap={toonRamp} side={DoubleSide} />
        <Ink px={OUTLINE.prop} />
      </mesh>
    </group>
  )
}

/** The backpack and crewneck the wind takes mid-flight. */
function FlyingClothes() {
  const pack = useRef<Group>(null)
  const shirt = useRef<Group>(null)
  const origin = useRef(new Vector3())
  useZoneFrame(() => {
    const t = progressOf('paperPlane')
    const k = range(t, PAPER_PLANE.swap, PAPER_PLANE.swap + 0.25)
    const visible = k > 0 && k < 1
    if (!visible) origin.current.copy(driver.position)
    for (const [g, dx, spin] of [
      [pack.current, -2.2, 6],
      [shirt.current, -3.0, -4],
    ] as const) {
      if (!g) continue
      g.visible = visible
      if (!visible) continue
      g.position.set(origin.current.x + dx * k, origin.current.y + 1.1 + k * 1.2 - k * k * 3.2, 0.3)
      g.rotation.set(k * spin, k * spin * 0.6, k * spin * 0.3)
    }
  })
  return (
    <group>
      <group ref={pack} visible={false}>
        <Block size={[0.4, 0.44, 0.2]} radius={0.09} color="#ffd34d" />
        <Block size={[0.3, 0.18, 0.06]} radius={0.05} color="#24407a" position={[0, -0.1, 0.12]} />
      </group>
      <group ref={shirt} visible={false}>
        <Block size={[0.5, 0.46, 0.08]} radius={0.06} color="#24407a" />
        {[1, -1].map((s) => (
          <Block key={s} size={[0.3, 0.13, 0.08]} radius={0.05} color="#24407a" position={[s * 0.36, 0.14, 0]} rotation={[0, 0, s * -0.4]} />
        ))}
      </group>
    </group>
  )
}

/** The page lifting off the floor before it folds into the plane. */
function FoldingPage() {
  const ref = useRef<Group>(null)
  useZoneFrame(() => {
    const g = ref.current
    if (!g) return
    const t = progressOf('paperPlane')
    const rise = smooth(range(t, 0.0, 0.08))
    const fold = range(t, 0.06, 0.15)
    g.visible = t > 0 && fold < 1
    g.position.set(PAPER_PLANE.launchX + 0.8, PAPER_PLANE.floorY + 0.05 + rise * 0.6, 0)
    g.rotation.set(-Math.PI / 2 + rise * 1.2, fold * 3, 0)
    // It grows out of the notebook floor instead of appearing on it.
    const grown = Math.max(0.001, smooth(range(t, 0, 0.05)))
    g.scale.set(grown * lerp(1, 0.05, fold), grown, lerp(1, 0.4, fold))
  })
  return (
    <group ref={ref} visible={false}>
      <Block size={[1.6, 2.0, 0.02]} radius={0.02} color="#fffefa" />
    </group>
  )
}

export default function PaperPlaneProps() {
  return (
    <group>
      <FoldingPage />
      <Plane />
      <FlyingClothes />
    </group>
  )
}
