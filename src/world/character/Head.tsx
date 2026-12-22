// Hesam's head, measured from his photos (see headShape.ts): a long face with nearly straight
// sides and a rounded, bearded jaw; dark hair cut short at the sides and swept up and back on
// top; thick low brows; a long straight nose; a full moustache; round black glasses.
// The beard, lips, eyes and brows are painted by the skin's own shader (faceMaterial.ts).
// The named groups (eyeL/R, pupilL/R, browL/R, mouth*, glasses, headSlot) are what the
// animator drives; the skin reads the eyes and brows back just before it draws.

import { useEffect, useMemo, useRef } from 'react'
import { CatmullRomCurve3, Color, TubeGeometry, Vector3, type BufferGeometry, type Group } from 'three'
import { BEARD_DARK, HAIR, HAIR_FADE, HAIR_LIGHT, LIP, MOUTH, SKIN, SKIN_SHADE, hidesHair, type Outfit } from './outfits'
import { INK, OUTLINE, softToon } from './toon'
import { Ink, Part } from './primitives'
import { HEAD_SCALE, HEAD_Y } from './rig'
import { HeadAccessories, Show } from './Accessories'
import { BROW_X, BROW_Y, EYE_X, EYE_Y, HEAD_C } from './face'
import { createFaceMaterial } from './faceMaterial'
import { growable } from './growth'
import { childHeadGeometry, earGeometry, ellipseRingGeometry, facePatchGeometry, hairGeometry, headGeometry, lockGeometry, noseGeometry } from './headShape'

const C = HEAD_C
/** Where his nose and moustache grow from: between the eyes, and under the nose. */
const NOSE_AT: [number, number, number] = [0, -0.02, 0.255]
const NOSE_BACK: [number, number, number] = [0, 0.02, -0.255]
const MOUSTACHE_Y = -0.125

/** Big round frames, a little wider than tall: from the bottom of his brows to below his nose tip. */
const LENS = { x: 0.108, y: -0.016, z: 0.284, rx: 0.074, ry: 0.064, rim: 0.0068, wrap: 0.1 }

/**
 * Swept locks: his hair is combed from his right over the top to his left, rising from the
 * hairline in a soft wave. Points are [angle around from the front (+ = his left), angle up from
 * level], root to tip.
 */
const LOCKS: { path: [number, number][]; w: number; h: number }[] = [
  { path: [[-24, 25], [-15, 34], [0, 48], [15, 62], [30, 76], [45, 90]], w: 0.055, h: 0.016 },
  { path: [[-46, 24], [-38, 36], [-22, 52], [-2, 68], [18, 83], [38, 98]], w: 0.05, h: 0.014 },
  { path: [[6, 27], [17, 37], [31, 50], [44, 62], [57, 74], [70, 86]], w: 0.05, h: 0.014 },
  { path: [[36, 25], [47, 34], [59, 45], [71, 56], [84, 65], [99, 73]], w: 0.042, h: 0.012 },
  { path: [[-62, 22], [-60, 34], [-50, 50], [-34, 66], [-14, 82], [8, 97]], w: 0.042, h: 0.012 },
]

/** As a boy the same locks fall forward from his crown into a fringe over his forehead. */
const CHILD_LOCKS: [number, number][][] = [
  [[-18, 74], [-13, 60], [-7, 46], [0, 33], [6, 21], [11, 8]],
  [[-50, 66], [-46, 53], [-40, 41], [-33, 30], [-26, 19], [-20, 8]],
  [[14, 74], [19, 60], [24, 47], [29, 34], [34, 22], [38, 10]],
  [[50, 66], [52, 55], [54, 44], [56, 34], [58, 24], [60, 14]],
  [[-76, 58], [-73, 48], [-68, 38], [-62, 29], [-56, 20], [-50, 11]],
]

const smooth = (t: number) => t * t * (3 - 2 * t)
const clamp01 = (t: number) => Math.min(1, Math.max(0, t))

function buildShapes() {
  // full moustache: covers the upper lip, a small notch under the nose, the ends turning down
  // into the beard at the corners of his mouth
  const moustache = facePatchGeometry(
    -0.108,
    0.108,
    (x) => {
      const a = Math.abs(x)
      return -0.113 - 0.006 * Math.exp(-((a / 0.01) ** 2)) - 6.2 * Math.max(0, a - 0.03) ** 2
    },
    (x) => {
      const a = Math.abs(x)
      return -0.161 - 0.004 * (Math.min(a, 0.07) / 0.07) ** 2 - 0.04 * smooth(clamp01((a - 0.065) / 0.04))
    },
    (u, v) => 0.004 + 0.013 * Math.pow(Math.sin(Math.PI * v), 0.6) * (1 - 0.45 * (2 * u - 1) ** 2),
  )
  // the smile line, translated so its ends sit on the mouth line however much he smiles
  const arc = 1.9
  const smile = new TubeGeometry(
    new CatmullRomCurve3(
      Array.from({ length: 9 }, (_, i) => {
        const a = -Math.PI / 2 - arc / 2 + (arc * i) / 8
        return new Vector3(Math.cos(a) * 0.046, Math.sin(a) * 0.046 + 0.046 * Math.cos(arc / 2), 0)
      }),
    ),
    16,
    0.0042,
    6,
    false,
  )
  const bridge = new TubeGeometry(
    new CatmullRomCurve3([new Vector3(-0.03, 0.012, 0.29), new Vector3(0, 0.026, 0.297), new Vector3(0.03, 0.012, 0.29)]),
    12,
    0.0062,
    6,
    false,
  )
  const temple = (s: 1 | -1) =>
    new TubeGeometry(
      new CatmullRomCurve3(
        [
          [0.181, 0.004, 0.274],
          [0.207, 0.012, 0.21],
          [0.236, 0.018, 0.11],
          [0.25, 0.014, 0.0],
          [0.252, -0.005, -0.055],
          [0.245, -0.035, -0.085],
        ].map(([x, y, z]) => new Vector3(s * x, y, z)),
      ),
      24,
      0.006,
      6,
      false,
    )
  return {
    skin: growable(headGeometry(), childHeadGeometry()),
    ear: earGeometry(),
    hair: growable(hairGeometry(false, new Color(HAIR), new Color(HAIR_FADE)), hairGeometry(false, undefined, undefined, true)),
    locks: LOCKS.map((l, i) => growable(lockGeometry(l.path, l.w, l.h, 0.003), lockGeometry(CHILD_LOCKS[i], 0.062, l.h, -0.004))),
    crop: hairGeometry(true, new Color(HAIR), new Color(HAIR_FADE)),
    moustache,
    nose: noseGeometry(),
    smile,
    rim: ellipseRingGeometry(LENS.rx, LENS.ry, LENS.rim),
    bridge,
    temples: [temple(1), temple(-1)] as BufferGeometry[],
  }
}

/** The hair takes its colours from its vertices: the combed top and the lighter, short sides. */
const hairMaterial = softToon({ vertexColors: true })

let shapes: ReturnType<typeof buildShapes> | null = null
/** Built once and shared by every Hesam on screen. */
const getShapes = () => (shapes ??= buildShapes())

export default function Head({ outfit }: { outfit: Outfit }) {
  const showHair = !hidesHair(outfit)
  const s = getShapes()
  const face = useMemo(() => createFaceMaterial(LIP), [])
  useEffect(() => () => face.material.dispose(), [face])

  const eyeL = useRef<Group>(null)
  const eyeR = useRef<Group>(null)
  const pupilL = useRef<Group>(null)
  const pupilR = useRef<Group>(null)
  const browL = useRef<Group>(null)
  const browR = useRef<Group>(null)

  /** Copy the animator's eyes and brows into the face shader. */
  const syncFace = () => {
    const st = face.state
    if (eyeL.current && pupilL.current) st.eyeL.set(eyeL.current.scale.y, pupilL.current.position.x, pupilL.current.position.y, eyeL.current.scale.x)
    if (eyeR.current && pupilR.current) st.eyeR.set(eyeR.current.scale.y, pupilR.current.position.x, pupilR.current.position.y, eyeR.current.scale.x)
    if (browL.current) st.browL.set(browL.current.position.y - BROW_Y, browL.current.rotation.z, browL.current.scale.y, browL.current.scale.z)
    if (browR.current) st.browR.set(browR.current.position.y - BROW_Y, browR.current.rotation.z, browR.current.scale.y, 0)
  }

  return (
    <group name="head" position={[0, HEAD_Y, 0]} scale={HEAD_SCALE}>
      <group position={[0, C, 0]}>
        {/* skin, with his beard, lips, eyes and brows painted on */}
        <mesh geometry={s.skin} material={face.material} onBeforeRender={syncFace}>
          <Ink px={OUTLINE.head} smooth />
        </mesh>

        {/* hair: swept up and back on top; a close crop under a helmet or cap */}
        <Show when={showHair}>
          <mesh geometry={s.hair} material={hairMaterial}>
            <Ink px={OUTLINE.head} smooth />
          </mesh>
          {s.locks.map((g, i) => (
            <Part key={i} color={HAIR_LIGHT} geometry={g} smooth outline={OUTLINE.small} />
          ))}
        </Show>
        <Show when={!showHair}>
          <mesh geometry={s.crop} material={hairMaterial}>
            <Ink px={OUTLINE.head} smooth />
          </mesh>
        </Show>

        {/* ears: top level with his eyes, lobes level with the bottom of his nose */}
        {[1, -1].map((side) => (
          <group key={side} position={[side * 0.233, -0.078, -0.035]} rotation={[0, side * 0.48, side * 0.06]} scale={1.1}>
            <Part color={SKIN} geometry={s.ear} smooth outline={OUTLINE.small} />
            <mesh position={[side * 0.017, 0.006, 0.004]} rotation={[0, (side * Math.PI) / 2, 0.5]}>
              <torusGeometry args={[0.034, 0.0065, 6, 18, Math.PI * 1.35]} />
              <meshToonMaterial color={SKIN_SHADE} />
            </mesh>
          </group>
        ))}

        {/* nose: long and straight, a defined tip, nostril wings */}
        <group name="nose" position={NOSE_AT}>
          <group position={NOSE_BACK}>
            <Part color={SKIN} geometry={s.nose} smooth outline={OUTLINE.small} />
            {[1, -1].map((side) => (
              <mesh key={side} position={[side * 0.017, -0.104, 0.306]} rotation={[0.5, 0, side * 0.35]} scale={[1.35, 0.55, 1]}>
                <sphereGeometry args={[0.0095, 10, 8]} />
                <meshBasicMaterial color="#3a221b" />
              </mesh>
            ))}
          </group>
        </group>

        {/* full moustache; a group of its own, so it can grow in */}
        <group name="moustache" position={[0, MOUSTACHE_Y, 0]}>
          <Part color={BEARD_DARK} geometry={s.moustache} position={[0, -MOUSTACHE_Y, 0]} smooth outline={OUTLINE.small} />
        </group>
      </group>

      {/* ---- what the animator drives ---- */}
      <group name="mouth" position={[0, C - 0.184, 0.273]}>
        <mesh name="mouthSmile" geometry={s.smile}>
          <meshBasicMaterial color={MOUTH} />
        </mesh>
        <mesh name="mouthO" scale={[1, 1.2, 0.4]} visible={false}>
          <sphereGeometry args={[0.02, 12, 10]} />
          <meshBasicMaterial color="#3b1a16" />
        </mesh>
        <mesh name="mouthFlat" rotation={[0, 0, Math.PI / 2]} visible={false}>
          <capsuleGeometry args={[0.0045, 0.07, 3, 6]} />
          <meshBasicMaterial color={MOUTH} />
        </mesh>
      </group>
      {[1, -1].map((side) => {
        const n = side === 1 ? 'L' : 'R'
        return (
          <group key={side} ref={side === 1 ? eyeL : eyeR} name={`eye${n}`} position={[side * EYE_X, EYE_Y, 0.24]}>
            <group ref={side === 1 ? pupilL : pupilR} name={`pupil${n}`} />
          </group>
        )
      })}
      <group ref={browL} name="browL" position={[BROW_X, BROW_Y, 0.26]} />
      <group ref={browR} name="browR" position={[-BROW_X, BROW_Y, 0.26]} />

      {/* ---- glasses: round black frames with a keyhole bridge ---- */}
      <group name="glasses" position={[0, C, 0]}>
        {[1, -1].map((side) => (
          <group key={side} position={[side * LENS.x, LENS.y, LENS.z]} rotation={[0, side * LENS.wrap, 0]}>
            <mesh geometry={s.rim}>
              <meshBasicMaterial color={INK} />
            </mesh>
            <mesh position={[0, 0, -0.003]} scale={[1, LENS.ry / LENS.rx, 1]}>
              <circleGeometry args={[LENS.rx - 0.004, 32]} />
              <meshBasicMaterial color="#cfe2f7" transparent opacity={0.06} depthWrite={false} />
            </mesh>
          </group>
        ))}
        <mesh geometry={s.bridge}>
          <meshBasicMaterial color={INK} />
        </mesh>
        {s.temples.map((g, i) => (
          <mesh key={i} geometry={g}>
            <meshBasicMaterial color={INK} />
          </mesh>
        ))}
      </group>

      {/* headgear was drawn for a rounder head: narrower and a little shallower fits his */}
      <group name="headSlot" position={[0, C, 0]} scale={[0.78, 1, 0.95]}>
        <HeadAccessories outfit={outfit} />
      </group>
    </group>
  )
}
