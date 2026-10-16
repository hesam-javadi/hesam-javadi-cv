// Hesam, modeled procedurally. Every part is a rounded primitive with cel shading and
// an ink outline, arranged as a joint hierarchy (named groups) that the animator drives.
// Segment meshes live in their own groups so limbs can stretch without shearing children.

import { useMemo } from 'react'
import { CatmullRomCurve3, TubeGeometry, Vector3 } from 'three'
import type { ThreeElements } from '@react-three/fiber'
import { BEARD, GLOVE, HAIR, HAIR_FADE, LIP, SKIN, hidesHair, outfits, type Outfit } from './outfits'
import { INK, OUTLINE, toonRamp } from './toon'
import { Block, Part } from './primitives'
import type { OutfitId } from '../conductor/timeline'
import { ChestAccessories, HandItem, HeadAccessories, Show } from './Accessories'

export { Block, Part }

const HEAD_C = 0.31 // head sphere center above the head joint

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

const HAIR_LIGHT = '#5d4130'

const TUFTS: { p: [number, number, number]; s: [number, number, number]; r?: [number, number, number]; light?: boolean }[] = [
  // forward-swept quiff along the front hairline
  { p: [-0.17, 0.585, 0.19], s: [0.14, 0.1, 0.13], r: [0.5, 0, 0.5] },
  { p: [-0.07, 0.64, 0.23], s: [0.16, 0.115, 0.14], r: [0.55, 0, 0.2], light: true },
  { p: [0.05, 0.655, 0.235], s: [0.17, 0.12, 0.145], r: [0.6, 0, -0.1] },
  { p: [0.16, 0.615, 0.2], s: [0.14, 0.105, 0.13], r: [0.5, 0, -0.45], light: true },
  // textured crown
  { p: [-0.1, 0.685, 0.08], s: [0.17, 0.1, 0.17], r: [0.2, 0, 0.25] },
  { p: [0.08, 0.695, 0.1], s: [0.18, 0.105, 0.17], r: [0.25, 0, -0.2], light: true },
  { p: [0.0, 0.69, -0.06], s: [0.2, 0.1, 0.18] },
  { p: [-0.15, 0.645, -0.1], s: [0.16, 0.09, 0.15], r: [0, 0, 0.45] },
  { p: [0.15, 0.645, -0.1], s: [0.16, 0.09, 0.15], r: [0, 0, -0.45], light: true },
  { p: [0.0, 0.64, -0.2], s: [0.19, 0.085, 0.13], r: [-0.3, 0, 0] },
]

function useTempleGeometry(side: 1 | -1) {
  return useMemo(() => {
    const y = HEAD_C + 0.06
    const pts = [
      new Vector3(side * 0.206, y, 0.338),
      new Vector3(side * 0.29, y, 0.26),
      new Vector3(side * 0.348, y, 0.12),
      new Vector3(side * 0.36, y - 0.005, -0.01),
      new Vector3(side * 0.345, y - 0.03, -0.07),
    ]
    return new TubeGeometry(new CatmullRomCurve3(pts), 20, 0.0095, 6, false)
  }, [side])
}

function Temple({ side }: { side: 1 | -1 }) {
  const geometry = useTempleGeometry(side)
  return (
    <mesh geometry={geometry}>
      <meshBasicMaterial color={INK} />
    </mesh>
  )
}

function Head({ outfit }: { outfit: Outfit }) {
  const c = HEAD_C
  return (
    <group name="head" position={[0, 0.05, 0]}>
      {/* skull */}
      <Part color={SKIN} position={[0, c, 0]} scale={[1, 1.03, 0.97]} outline={OUTLINE.head}>
        <sphereGeometry args={[0.34, 40, 28]} />
      </Part>
      {/* ears */}
      {[1, -1].map((side) => (
        <Part key={side} color={SKIN} position={[side * 0.33, c - 0.01, -0.02]} scale={[0.5, 1, 0.8]} outline={OUTLINE.small}>
          <sphereGeometry args={[0.072, 14, 10]} />
        </Part>
      ))}
      {/* faded sides and back */}
      <Part color={HAIR_FADE} position={[0, c, 0]} scale={[1.012, 1.04, 0.985]} outline={0}>
        <sphereGeometry args={[0.343, 32, 18, Math.PI - 0.42, Math.PI + 0.84, 0.75, 0.95]} />
      </Part>
      {/* top cap and textured crop */}
      <Show when={!hidesHair(outfit)}>
        <Part color={HAIR} position={[0, c + 0.015, 0]} rotation={[-0.32, 0, 0]} scale={[1.045, 1.1, 1.04]} outline={OUTLINE.head}>
          <sphereGeometry args={[0.35, 32, 14, 0, Math.PI * 2, 0, 1.1]} />
        </Part>
        {TUFTS.map((t, i) => (
          <Part key={i} color={t.light ? HAIR_LIGHT : HAIR} position={t.p} scale={t.s} rotation={t.r ?? [0, 0, 0]} outline={OUTLINE.small}>
            <sphereGeometry args={[1, 14, 10]} />
          </Part>
        ))}
      </Show>
      {/* beard, chin volume, sideburns and moustache */}
      <Part color={BEARD} position={[0, c, 0]} rotation={[0.26, 0, 0]} scale={[1.015, 1.04, 0.99]} outline={OUTLINE.head}>
        <sphereGeometry args={[0.345, 32, 16, Math.PI / 2 - 1.62, 3.24, 1.72, 1.1]} />
      </Part>
      <Part color={BEARD} position={[0, c - 0.255, 0.125]} scale={[1.15, 0.78, 0.9]} outline={OUTLINE.head}>
        <sphereGeometry args={[0.14, 20, 14]} />
      </Part>
      {[1, -1].map((side) => (
        <Part key={side} color={BEARD} position={[side * 0.316, c - 0.04, 0.05]} outline={0}>
          <capsuleGeometry args={[0.036, 0.11, 4, 8]} />
        </Part>
      ))}
      <Part color={BEARD} position={[0, c - 0.122, 0.322]} rotation={[0, 0, Math.PI / 2]} outline={OUTLINE.small}>
        <capsuleGeometry args={[0.03, 0.11, 4, 10]} />
      </Part>
      {/* mouth variants, the face controller shows one */}
      <group name="mouth" position={[0, c - 0.182, 0.306]}>
        <Part name="mouthSmile" color={LIP} rotation={[0, 0, Math.PI]} outline={0}>
          <torusGeometry args={[0.04, 0.012, 6, 14, Math.PI]} />
        </Part>
        <Part name="mouthO" color="#3b1a16" scale={[1, 1.25, 0.5]} outline={0} visible={false}>
          <sphereGeometry args={[0.03, 12, 10]} />
        </Part>
        <Part name="mouthFlat" color={LIP} rotation={[0, 0, Math.PI / 2]} outline={0} visible={false}>
          <capsuleGeometry args={[0.011, 0.05, 3, 6]} />
        </Part>
      </group>
      {/* nose */}
      <Part color={SKIN} position={[0, c - 0.045, 0.332]} scale={[0.85, 1, 0.9]} outline={OUTLINE.small}>
        <sphereGeometry args={[0.052, 14, 10]} />
      </Part>
      {/* eyes */}
      {[1, -1].map((side) => {
        const n = side === 1 ? 'L' : 'R'
        return (
          <group key={side} name={`eye${n}`} position={[side * 0.122, c + 0.035, 0.302]}>
            <mesh scale={[1, 1.1, 0.45]}>
              <sphereGeometry args={[0.052, 16, 12]} />
              <meshBasicMaterial color="#ffffff" />
            </mesh>
            <group name={`pupil${n}`} position={[0, 0, 0.018]}>
              <mesh scale={[1, 1.15, 0.5]}>
                <sphereGeometry args={[0.031, 14, 10]} />
                <meshBasicMaterial color="#2a1a12" />
              </mesh>
              <mesh position={[0.011, 0.013, 0.012]}>
                <sphereGeometry args={[0.009, 8, 6]} />
                <meshBasicMaterial color="#ffffff" />
              </mesh>
            </group>
          </group>
        )
      })}
      {/* eyebrows */}
      {[1, -1].map((side) => (
        <group key={side} name={side === 1 ? 'browL' : 'browR'} position={[side * 0.125, c + 0.168, 0.3]}>
          <mesh rotation={[0, 0, Math.PI / 2 - side * 0.1]}>
            <capsuleGeometry args={[0.027, 0.1, 4, 8]} />
            <meshToonMaterial color={BEARD} gradientMap={toonRamp} />
          </mesh>
        </group>
      ))}
      {/* glasses */}
      <group name="glasses">
        {[1, -1].map((side) => (
          <group key={side} position={[side * 0.122, c + 0.035, 0.338]}>
            <mesh>
              <torusGeometry args={[0.086, 0.0135, 10, 36]} />
              <meshBasicMaterial color={INK} />
            </mesh>
            <mesh position={[0, 0, -0.004]}>
              <circleGeometry args={[0.082, 28]} />
              <meshBasicMaterial color="#cfe2f7" transparent opacity={0.14} depthWrite={false} />
            </mesh>
          </group>
        ))}
        <mesh position={[0, c + 0.06, 0.346]} rotation={[0, 0, Math.PI / 2]}>
          <capsuleGeometry args={[0.011, 0.05, 3, 6]} />
          <meshBasicMaterial color={INK} />
        </mesh>
        <Temple side={1} />
        <Temple side={-1} />
      </group>
      <group name="headSlot" position={[0, c, 0]}>
        <HeadAccessories outfit={outfit} />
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
