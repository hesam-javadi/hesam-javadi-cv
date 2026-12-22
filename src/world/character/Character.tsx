// Hesam, modelled procedurally. The named groups are his joints: the animator turns them, the
// skinned body (Body.tsx) follows them, and his head and whatever he carries hang from them.

import { useMemo, type ReactNode } from 'react'
import type { ThreeElements } from '@react-three/fiber'
import type { OutfitId } from '../conductor/timeline'
import { ChestAccessories, HandItem } from './Accessories'
import Body from './Body'
import Head from './Head'
import { outfits, type Outfit } from './outfits'
import { Block, Part } from './primitives'
import { ANKLE_Y, BALL_Z, CHEST_Y, FINGER, FORE_ARM, HIP, HIPS_Y, KNUCKLE, NECK_Y, SHIN, SHOULDER, SPINE_Y, THIGH, THUMB, UPPER_ARM } from './rig'
import { SoftContext } from './toon'

export { Block, Part }

/**
 * A length of limb that can stretch. The joint below it is a sibling, so it moves with the
 * stretch (the animator repositions it) without being sheared by it.
 */
function Leg({ side }: { side: 1 | -1 }) {
  const n = side === 1 ? 'L' : 'R'
  return (
    <group name={`hip${n}`} position={[HIP.x * side, HIP.y, 0]}>
      <group name={`thigh${n}`} />
      <group name={`knee${n}`} position={[0, -THIGH, 0]}>
        <group name={`shin${n}`} />
        <group name={`ankle${n}`} position={[0, -SHIN, 0]}>
          <group name={`toe${n}`} position={[0, 0.03 - ANKLE_Y, BALL_Z]} />
        </group>
      </group>
    </group>
  )
}

function Arm({ side, children }: { side: 1 | -1; children: ReactNode }) {
  const n = side === 1 ? 'L' : 'R'
  return (
    <group name={`shoulder${n}`} position={[SHOULDER.x * side, SHOULDER.y, 0]}>
      <group name={`upperArm${n}`} />
      <group name={`elbow${n}`} position={[0, -UPPER_ARM, 0]}>
        <group name={`foreArm${n}`} />
        <group name={`hand${n}`} position={[0, -FORE_ARM, 0]}>
          <group name={`fingers${n}`} position={[0, -KNUCKLE, 0]}>
            <group name={`tips${n}`} position={[0, -FINGER, 0]} />
          </group>
          <group name={`thumb${n}`} position={[-side * THUMB.x, THUMB.y, THUMB.z]} />
          {/* a closed hand's hollow, on the palm side */}
          <group name={`grip${n}`} position={[-side * 0.03, -0.075, 0.004]}>
            {children}
          </group>
        </group>
      </group>
    </group>
  )
}

export default function Character({ outfit: outfitId, ...props }: ThreeElements['group'] & { outfit: OutfitId }) {
  const outfit: Outfit = outfits[outfitId]
  const hitMaterialProps = useMemo(() => ({ visible: false }), [])
  return (
    <SoftContext.Provider value={true}>
      <group {...props}>
        {/* body: volume-preserving squash container */}
        <group name="body">
          <group name="hips" position={[0, HIPS_Y, 0]}>
            <Leg side={1} />
            <Leg side={-1} />
            <group name="spine" position={[0, SPINE_Y, 0]}>
              <group name="chest" position={[0, CHEST_Y, 0]}>
                <group name="torso" />
                <Arm side={1}>
                  <HandItem outfit={outfit} side={1} />
                </Arm>
                <Arm side={-1}>
                  <HandItem outfit={outfit} side={-1} />
                </Arm>
                <group name="neck" position={[0, NECK_Y, 0]}>
                  <Head outfit={outfit} />
                </group>
                <group name="chestSlot">
                  <ChestAccessories outfit={outfit} />
                </group>
              </group>
            </group>
          </group>
          {/* after the joints it follows */}
          <Body outfit={outfitId} />
        </group>
        {/* invisible hit proxy for pointer reactions */}
        <mesh name="hitProxy" position={[0, 1.05, 0]}>
          <capsuleGeometry args={[0.34, 1.4, 4, 8]} />
          <meshBasicMaterial {...hitMaterialProps} />
        </mesh>
      </group>
    </SoftContext.Provider>
  )
}
