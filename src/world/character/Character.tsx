// Hesam, modeled procedurally. Every part is a rounded primitive with cel shading and
// an ink outline, arranged as a joint hierarchy (named groups) that the animator drives.
// Segment meshes live in their own groups so limbs can stretch without shearing children.

import { useMemo } from 'react'
import type { ThreeElements } from '@react-three/fiber'
import { GLOVE, SKIN, outfits, type Outfit } from './outfits'
import { OUTLINE } from './toon'
import { Block, Part } from './primitives'
import type { OutfitId } from '../conductor/timeline'
import { ChestAccessories, HandItem } from './Accessories'
import Head from './Head'

export { Block, Part }

function Shoe({ side, outfit }: { side: 1 | -1; outfit: Outfit }) {
  const s = outfit.shoes
  return (
    <group>
      <Part color={s.collar} position={[0, 0.0, -0.005]} outline={OUTLINE.small}>
        <cylinderGeometry args={[0.088, 0.092, 0.07, 16]} />
      </Part>
      <Block size={[0.19, 0.15, 0.3]} radius={0.065} color={s.upper} position={[0, -0.085, 0.035]} />
      <Block size={[0.196, 0.075, 0.13]} radius={0.035} color={s.panel} position={[0, -0.12, 0.13]} outline={0} />
      <Block size={[0.212, 0.056, 0.335]} radius={0.026} color={s.sole} position={[0, -0.176, 0.04]} />
      <Block size={[0.062, 0.075, 0.03]} radius={0.012} color={s.tab} position={[0, -0.03, -0.122]} outline={0} />
      <Block size={[0.008, 0.032, 0.17]} radius={0.004} color={s.tab} position={[side * 0.097, -0.095, 0.04]} outline={0} />
    </group>
  )
}

function Leg({ side, outfit }: { side: 1 | -1; outfit: Outfit }) {
  const n = side === 1 ? 'L' : 'R'
  const pants = outfit.bottom.color
  return (
    <group name={`hip${n}`} position={[0.112 * side, -0.02, 0]}>
      <group name={`thigh${n}`}>
        <Part color={pants} position={[0, -0.14, 0]}>
          <capsuleGeometry args={[0.108, 0.17, 6, 14]} />
        </Part>
      </group>
      <group name={`knee${n}`} position={[0, -0.28, 0]}>
        <group name={`shin${n}`}>
          <Part color={pants} position={[0, -0.12, 0]}>
            <capsuleGeometry args={[0.102, 0.16, 6, 14]} />
          </Part>
          <Part color={outfit.bottom.cuff ?? outfit.bottom.seam} position={[0, -0.225, 0]} outline={OUTLINE.small}>
            <cylinderGeometry args={[0.104, 0.108, 0.04, 16]} />
          </Part>
        </group>
        <group name={`ankle${n}`} position={[0, -0.26, 0]}>
          <Shoe side={side} outfit={outfit} />
        </group>
      </group>
    </group>
  )
}

function Arm({ side, outfit }: { side: 1 | -1; outfit: Outfit }) {
  const n = side === 1 ? 'L' : 'R'
  const long = outfit.top.sleeve === 'long'
  const hand = outfit.accessories.includes('gloves') ? GLOVE : SKIN
  return (
    <group name={`shoulder${n}`} position={[0.262 * side, 0.2, 0]}>
      <Part color={outfit.top.color} position={[0, -0.055, 0]}>
        <cylinderGeometry args={[0.1, 0.112, 0.17, 16]} />
      </Part>
      <group name={`upperArm${n}`}>
        <Part color={long ? outfit.top.color : SKIN} position={[0, -0.11, 0]}>
          <capsuleGeometry args={[long ? 0.075 : 0.066, 0.13, 6, 12]} />
        </Part>
      </group>
      <group name={`elbow${n}`} position={[0, -0.215, 0]}>
        <group name={`foreArm${n}`}>
          <Part color={long ? outfit.top.color : SKIN} position={[0, -0.085, 0]}>
            <capsuleGeometry args={[long ? 0.07 : 0.062, 0.11, 6, 12]} />
          </Part>
          {long && (
            <Part color={outfit.top.cuff ?? outfit.top.color} position={[0, -0.165, 0]} outline={OUTLINE.small}>
              <cylinderGeometry args={[0.072, 0.076, 0.045, 14]} />
            </Part>
          )}
        </group>
        <group name={`hand${n}`} position={[0, -0.2, 0]}>
          <Part color={hand} scale={[1, 0.95, 0.9]} position={[0, -0.035, 0]}>
            <sphereGeometry args={[0.082, 18, 14]} />
          </Part>
          <Part color={hand} position={[-side * 0.045, -0.01, 0.055]} rotation={[0.6, 0, side * 0.5]} outline={OUTLINE.small}>
            <capsuleGeometry args={[0.027, 0.04, 4, 8]} />
          </Part>
          <group name={`grip${n}`} position={[0, -0.05, 0.04]}>
            <HandItem outfit={outfit} side={side} />
          </group>
        </group>
      </group>
    </group>
  )
}

export default function Character({ outfit: outfitId, ...props }: ThreeElements['group'] & { outfit: OutfitId }) {
  const outfit = outfits[outfitId]
  const hitMaterialProps = useMemo(() => ({ visible: false }), [])
  return (
    <group {...props}>
      {/* body: volume-preserving squash container */}
      <group name="body">
        <group name="hips" position={[0, 0.74, 0]}>
          <Block size={[0.44, 0.2, 0.3]} radius={0.09} color={outfit.bottom.color} position={[0, 0.02, 0]} />
          <Block size={[0.446, 0.035, 0.306]} radius={0.015} color={outfit.bottom.seam} position={[0, 0.105, 0]} outline={0} />
          <Leg side={1} outfit={outfit} />
          <Leg side={-1} outfit={outfit} />
          <group name="spine" position={[0, 0.06, 0]}>
            <group name="chest" position={[0, 0.18, 0]}>
              <group name="torso">
                <Block size={[0.5, 0.5, 0.32]} radius={0.13} color={outfit.top.color} position={[0, 0.06, 0]} />
              </group>
              <Part color={outfit.top.color} position={[0, 0.303, 0.015]} rotation={[Math.PI / 2, 0, 0]} outline={OUTLINE.small}>
                <torusGeometry args={[0.088, 0.022, 8, 20]} />
              </Part>
              <Arm side={1} outfit={outfit} />
              <Arm side={-1} outfit={outfit} />
              <group name="neck" position={[0, 0.29, 0]}>
                <Part color={SKIN} position={[0, 0.03, 0]} outline={OUTLINE.small}>
                  <cylinderGeometry args={[0.074, 0.08, 0.1, 14]} />
                </Part>
                <Head outfit={outfit} />
              </group>
              <group name="chestSlot">
                <ChestAccessories outfit={outfit} />
              </group>
            </group>
          </group>
        </group>
      </group>
      {/* invisible hit proxy for pointer reactions */}
      <mesh name="hitProxy" position={[0, 1.05, 0]}>
        <capsuleGeometry args={[0.42, 1.25, 4, 8]} />
        <meshBasicMaterial {...hitMaterialProps} />
      </mesh>
    </group>
  )
}
