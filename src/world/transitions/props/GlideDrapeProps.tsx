import { useRef } from 'react'
import type { Group } from 'three'
import { driver } from '../../character/driver'
import { OUTLINE } from '../../character/toon'
import { WingRig } from '../../fx/Wing'
import { Part, progressOf, range, smooth } from '../../zones/kit'
import { GLIDE_DRAPE } from '../layout'
import { useZoneFrame } from '../../zones/slot'

/** The wing during launch and glide. */
function LaunchWing() {
  const ref = useRef<Group>(null)
  useZoneFrame(() => {
    const g = ref.current
    if (!g) return
    g.position.copy(driver.position)
    g.scale.setScalar(driver.scale)
    g.rotation.y = 0.35
  })
  return (
    <group ref={ref}>
      <WingRig
        getOpen={() => {
          const t = progressOf('glideDrape')
          if (t <= 0 || t >= 1) return 0
          return smooth(range(t, 0.04, 0.2)) * (1 - smooth(range(t, 0.68, 0.76)))
        }}
      />
    </group>
  )
}

/** The collapsed wing draped over him like a sheet; he wriggles out from under it. */
function Drape() {
  const ref = useRef<Group>(null)
  useZoneFrame((state) => {
    const g = ref.current
    if (!g) return
    const t = progressOf('glideDrape')
    const fall = smooth(range(t, 0.7, GLIDE_DRAPE.coverStart + 0.02))
    const lift = smooth(range(t, GLIDE_DRAPE.coverEnd - 0.02, 1))
    // It opens out of the folding wing above him, and shrinks to nothing as it slides off.
    const size = smooth(range(t, 0.7, 0.74)) * (1 - lift)
    g.visible = size > 0.02
    if (!g.visible) return
    const s = driver.scale * size
    g.position.set(driver.position.x - lift * 1.4, driver.position.y + (2.6 - fall * 2.6 + lift * 0.6) * driver.scale, driver.position.z - lift * 0.8)
    const wobble = t > GLIDE_DRAPE.coverStart && t < GLIDE_DRAPE.coverEnd ? Math.sin(state.clock.elapsedTime * 16) * 0.08 : 0
    g.scale.set(s * (1 + wobble), s * (1 - wobble * 0.6), s)
    g.rotation.z = lift * -0.9
  })
  return (
    <group ref={ref} visible={false}>
      {/* a soft dome of fabric covering him down to the knees */}
      <Part color="#ff7a59" position={[0, 0.12, 0]} scale={[0.95, 2.2, 0.85]} outline={OUTLINE.prop}>
        <sphereGeometry args={[0.9, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.62]} />
      </Part>
      <Part color="#ffc93c" position={[0, 0.14, 0]} scale={[0.96, 2.21, 0.86]} outline={0}>
        <sphereGeometry args={[0.9, 24, 4, Math.PI * 0.42, 0.25, 0, Math.PI * 0.6]} />
      </Part>
      <Part color="#2bb3a3" position={[0, 0.14, 0]} scale={[0.96, 2.21, 0.86]} outline={0}>
        <sphereGeometry args={[0.9, 24, 4, Math.PI * 1.3, 0.25, 0, Math.PI * 0.6]} />
      </Part>
    </group>
  )
}

export default function GlideDrapeProps() {
  return (
    <group>
      <LaunchWing />
      <Drape />
    </group>
  )
}
