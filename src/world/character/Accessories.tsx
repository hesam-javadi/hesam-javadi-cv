// Outfit accessories, mounted inside the joint they belong to so they inherit its motion.
// Head items live in the head slot (origin = skull center; drawn for a skull of radius 0.34, the
// slot narrows them to fit his head), chest items
// in the chest slot (origin = chest joint, about the middle of his breastbone), and hand items in each hand's grip.

import { useMemo, type ReactNode } from 'react'
import { Vector3 } from 'three'
import { sweepGeometry } from './headShape'
import type { Outfit } from './outfits'
import { Block, Part } from './primitives'
import { OUTLINE } from './toon'

const has = (o: Outfit, id: Outfit['accessories'][number]) => o.accessories.includes(id)

// ---------- head ----------

function Helmet() {
  return (
    <group>
      {/* open-face paragliding helmet */}
      <Part color="#ff7a59" position={[0, 0.03, -0.01]} scale={[1, 0.95, 1.03]} outline={OUTLINE.head}>
        <sphereGeometry args={[0.415, 32, 18, 0, Math.PI * 2, 0, 1.5]} />
      </Part>
      <Part color="#ffffff" position={[0, 0.03, -0.01]} scale={[1.006, 0.956, 1.036]} outline={0}>
        <sphereGeometry args={[0.415, 32, 6, Math.PI * 0.5 - 0.09, 0.18, 0, 1.45]} />
      </Part>
      {/* brim over the forehead */}
      <Block size={[0.5, 0.035, 0.1]} radius={0.016} color="#1f2a36" position={[0, 0.22, 0.36]} rotation={[0.35, 0, 0]} />
      {/* ear pads and chin strap */}
      {[1, -1].map((s) => (
        <Part key={s} color="#1f2a36" position={[s * 0.36, -0.06, -0.01]} rotation={[0, 0, Math.PI / 2]} outline={OUTLINE.small}>
          <cylinderGeometry args={[0.1, 0.1, 0.06, 18]} />
        </Part>
      ))}
      <Part color="#1f2a36" position={[0, -0.2, 0.05]} rotation={[Math.PI / 2 + 0.25, 0, 0]} outline={0}>
        <torusGeometry args={[0.33, 0.013, 6, 30, Math.PI]} />
      </Part>
    </group>
  )
}

function BackwardsCap() {
  return (
    <group rotation={[-0.12, Math.PI, 0]} scale={[0.88, 1, 0.92]} position={[0, 0, -0.02]}>
      <Part color="#ff8a1f" position={[0, 0.06, 0]} scale={[1.02, 0.9, 1.02]} outline={OUTLINE.head}>
        <sphereGeometry args={[0.37, 32, 16, 0, Math.PI * 2, 0, 1.4]} />
      </Part>
      <Part color="#ffffff" position={[0, 0.33, 0.12]} outline={0}>
        <sphereGeometry args={[0.035, 10, 8]} />
      </Part>
      {/* brim, which ends up at the back because the cap is turned around */}
      <Block size={[0.36, 0.035, 0.26]} radius={0.016} color="#e5741a" position={[0, 0.115, 0.42]} rotation={[0.12, 0, 0]} />
      <Block size={[0.12, 0.08, 0.02]} radius={0.01} color="#ffffff" position={[0, 0.12, 0.345]} outline={0} />
    </group>
  )
}

function Headphones() {
  return (
    <group>
      <Part color="#232838" position={[0, 0.03, 0]} rotation={[0, 0, 0]} outline={OUTLINE.small}>
        <torusGeometry args={[0.41, 0.03, 8, 36, Math.PI]} />
      </Part>
      {[1, -1].map((s) => (
        <group key={s} position={[s * 0.38, 0.0, 0]}>
          <Part color="#232838" rotation={[0, 0, Math.PI / 2]} outline={OUTLINE.small}>
            <cylinderGeometry args={[0.12, 0.12, 0.09, 22]} />
          </Part>
          <Part color="#38d6e0" position={[s * 0.048, 0, 0]} rotation={[0, 0, Math.PI / 2]} outline={0}>
            <cylinderGeometry args={[0.07, 0.07, 0.012, 20]} />
          </Part>
        </group>
      ))}
    </group>
  )
}

function Headset() {
  return (
    <group>
      <Part color="#1c1f26" position={[0, 0.03, 0]} outline={OUTLINE.small}>
        <torusGeometry args={[0.405, 0.016, 6, 36, Math.PI]} />
      </Part>
      <Part color="#1c1f26" position={[-0.37, 0.0, 0]} rotation={[0, 0, Math.PI / 2]} outline={OUTLINE.small}>
        <cylinderGeometry args={[0.085, 0.085, 0.06, 18]} />
      </Part>
      {/* mic boom toward the mouth */}
      <Part color="#1c1f26" position={[-0.27, -0.15, 0.21]} rotation={[0.2, -0.95, 0.35]} outline={0}>
        <capsuleGeometry args={[0.012, 0.3, 3, 6]} />
      </Part>
      <Part color="#2a2f38" position={[-0.13, -0.2, 0.32]} scale={[1.3, 1, 1]} outline={OUTLINE.small}>
        <sphereGeometry args={[0.026, 10, 8]} />
      </Part>
      <Part color="#3fd0a6" position={[-0.17, -0.19, 0.335]} outline={0}>
        <sphereGeometry args={[0.009, 6, 6]} />
      </Part>
    </group>
  )
}

function Pencil() {
  return (
    <group position={[-0.355, 0.03, 0.02]} rotation={[0.25, 0, 0.35]}>
      <Part color="#ffd34d" outline={OUTLINE.small}>
        <cylinderGeometry args={[0.02, 0.02, 0.26, 6]} />
      </Part>
      <Part color="#f4a9b8" position={[0, 0.14, 0]} outline={OUTLINE.small}>
        <cylinderGeometry args={[0.02, 0.02, 0.03, 8]} />
      </Part>
      <Part color="#f0d8b0" position={[0, -0.155, 0]} rotation={[Math.PI, 0, 0]} outline={OUTLINE.small}>
        <coneGeometry args={[0.02, 0.05, 6]} />
      </Part>
    </group>
  )
}

/**
 * Every accessory stays built and is only shown or hidden, so changing outfit mid-journey
 * never mounts meshes (building their outlines cost ~100 ms, a visible hitch).
 */
export function Show({ when, children }: { when: boolean; children: ReactNode }) {
  return <group visible={when}>{children}</group>
}

export function HeadAccessories({ outfit }: { outfit: Outfit }) {
  return (
    <>
      <Show when={has(outfit, 'helmet')}>
        <Helmet />
      </Show>
      <Show when={has(outfit, 'cap')}>
        <BackwardsCap />
      </Show>
      <Show when={has(outfit, 'headphones')}>
        <Headphones />
      </Show>
      <Show when={has(outfit, 'headset')}>
        <Headset />
      </Show>
      <Show when={has(outfit, 'pencil')}>
        <Pencil />
      </Show>
    </>
  )
}

// ---------- chest ----------
// Jackets, vests and hoods are part of the body mesh (bodyShape.ts); these are the hard things
// that hang on it. The chest's surface is about 0.13 in front of the joint and 0.13 behind.

const BONE = '#f4f5f7'

/** A flat strap following the chest from the shoulder down, front or back. */
function Strap({ x, width, color, back = false, bottom = -0.2 }: { x: number; width: number; color: string; back?: boolean; bottom?: number }) {
  const geometry = useMemo(() => {
    const d = back ? -1 : 1
    const pts = back
      ? [[0.8, 0.272, 0.02], [0.86, 0.25, 0.1], [0.95, 0.18, 0.142], [1, 0.05, 0.142], [1, bottom, 0.128]]
      : [[0.8, 0.272, 0.0], [0.84, 0.255, 0.07], [0.92, 0.205, 0.118], [1, 0.1, 0.15], [1, 0, 0.148], [1, bottom, 0.134]]
    return sweepGeometry(
      pts.map(([k, y, z]) => new Vector3(x * k, y, z * d)),
      () => width / 2,
      () => 0.0085,
      (t) => new Vector3(0, 1 - Math.min(1, t * 2.2), d * Math.min(1, 0.25 + t * 2.2)).normalize(),
      18,
      8,
    )
  }, [x, width, back, bottom])
  return <Part color={color} geometry={geometry} smooth outline={OUTLINE.small} />
}

function Lanyard() {
  const cord = useMemo(
    () =>
      sweepGeometry(
        [[-0.078, 0.268, 0.02], [-0.07, 0.235, 0.088], [-0.04, 0.12, 0.146], [-0.008, 0.01, 0.15], [0.008, 0.01, 0.15], [0.04, 0.12, 0.146], [0.07, 0.235, 0.088], [0.078, 0.268, 0.02]].map(
          ([x, y, z]) => new Vector3(x, y, z),
        ),
        () => 0.0085,
        () => 0.003,
        new Vector3(0, 0.2, 1),
        30,
        6,
      ),
    [],
  )
  return (
    <group>
      <Part color="#2fae88" geometry={cord} smooth outline={0} />
      {/* the badge swings from the end of the cord (the animator moves it) */}
      <group name="dangle" position={[0, 0.008, 0.156]}>
        <Block size={[0.018, 0.022, 0.012]} radius={0.004} color="#c9ced8" position={[0, -0.006, 0]} outline={0} />
        <group position={[0, -0.078, 0.004]}>
          <Block size={[0.096, 0.128, 0.008]} radius={0.004} color={BONE} outline={OUTLINE.small} />
          <Block size={[0.096, 0.03, 0.01]} radius={0.004} color="#15324f" position={[0, 0.049, 0.0005]} outline={0} />
          <Block size={[0.036, 0.042, 0.01]} radius={0.004} color="#f2c14e" position={[-0.021, -0.004, 0.0008]} outline={0} />
          <Block size={[0.03, 0.008, 0.01]} radius={0.003} color="#9aa6b2" position={[0.022, 0.006, 0.0008]} outline={0} />
          <Block size={[0.03, 0.008, 0.01]} radius={0.003} color="#9aa6b2" position={[0.022, -0.012, 0.0008]} outline={0} />
          <Block size={[0.07, 0.008, 0.01]} radius={0.003} color="#9aa6b2" position={[0, -0.044, 0.0008]} outline={0} />
        </group>
      </group>
    </group>
  )
}

function Harness() {
  const web = '#1f2a36'
  return (
    <group>
      {[1, -1].map((s) => (
        <group key={s}>
          <Strap x={s * 0.105} width={0.044} color={web} bottom={-0.24} />
          {/* carabiners where the risers clip in */}
          <Part color="#c9ced8" position={[s * 0.115, -0.19, 0.152]} scale={[0.75, 1.15, 1]} outline={OUTLINE.small}>
            <torusGeometry args={[0.028, 0.0075, 6, 16]} />
          </Part>
        </group>
      ))}
      {/* chest strap with its buckle */}
      <Block size={[0.23, 0.032, 0.014]} radius={0.006} color={web} position={[0, 0.045, 0.158]} outline={0} />
      <Block size={[0.05, 0.048, 0.02]} radius={0.008} color="#ff7a59" position={[0, 0.045, 0.164]} outline={OUTLINE.small} />
      {/* back protector and seat */}
      <Block size={[0.33, 0.5, 0.13]} radius={0.055} color="#3a4a5d" position={[0, -0.02, -0.195]} outline={OUTLINE.body} />
      <Block size={[0.336, 0.045, 0.136]} radius={0.018} color="#ff7a59" position={[0, 0.13, -0.195]} outline={0} />
      <Block size={[0.2, 0.16, 0.03]} radius={0.014} color="#2b3846" position={[0, -0.07, -0.258]} outline={OUTLINE.small} />
    </group>
  )
}

function Variometer() {
  return (
    <group position={[-0.105, 0.125, 0.166]} rotation={[-0.12, 0, 0]}>
      <Block size={[0.074, 0.056, 0.022]} radius={0.01} color={BONE} outline={OUTLINE.small} />
      <Block size={[0.054, 0.034, 0.008]} radius={0.004} color="#1f2a36" position={[0, 0.003, 0.012]} outline={0} />
      <Block size={[0.032, 0.008, 0.008]} radius={0.003} color="#3fd0a6" position={[0, 0.007, 0.0145]} outline={0} />
    </group>
  )
}

/** Shirt collar points and the knotted tie. */
function Tie() {
  return (
    <group>
      {[1, -1].map((s) => (
        <Block key={s} size={[0.062, 0.034, 0.012]} radius={0.005} color="#e8f0fa" position={[s * 0.036, 0.258, 0.082]} rotation={[-0.75, s * 0.35, s * -0.5]} outline={OUTLINE.small} />
      ))}
      <Block size={[0.036, 0.034, 0.024]} radius={0.009} color="#a81f35" position={[0, 0.243, 0.094]} rotation={[-0.6, 0, 0]} outline={OUTLINE.small} />
      <group name="dangle" position={[0, 0.226, 0.105]}>
        <Block size={[0.044, 0.1, 0.012]} radius={0.005} color="#b4233a" position={[0, -0.05, 0.017]} rotation={[-0.38, 0, 0]} outline={OUTLINE.small} />
        <Block size={[0.056, 0.22, 0.012]} radius={0.005} color="#b4233a" position={[0, -0.195, 0.037]} rotation={[-0.02, 0, 0]} outline={OUTLINE.small} />
        {[-0.07, -0.15, -0.23].map((y) => (
          <Block key={y} size={[0.05, 0.012, 0.004]} radius={0.002} color="#d9a441" position={[0, y, y > -0.1 ? 0.034 : 0.0435]} rotation={[y > -0.1 ? -0.38 : 0, 0, 0.5]} outline={0} />
        ))}
      </group>
    </group>
  )
}

/** The trader's floor badge, pinned to his jacket. */
function Badge() {
  return (
    <group position={[0.128, 0.1, 0.139]} rotation={[-0.05, 0.42, 0]}>
      <Block size={[0.076, 0.05, 0.01]} radius={0.004} color={BONE} outline={OUTLINE.small} />
      <Block size={[0.05, 0.016, 0.01]} radius={0.004} color="#1c1f26" position={[0, 0.002, 0.002]} outline={0} />
    </group>
  )
}

function Backpack() {
  return (
    <group>
      <Block size={[0.29, 0.38, 0.14]} radius={0.06} color="#f2c33b" position={[0, 0.015, -0.205]} outline={OUTLINE.body} />
      <Block size={[0.22, 0.16, 0.05]} radius={0.022} color="#24407a" position={[0, -0.065, -0.282]} outline={OUTLINE.small} />
      <Block size={[0.18, 0.01, 0.012]} radius={0.004} color="#d9dee6" position={[0, -0.012, -0.305]} outline={0} />
      <Block size={[0.26, 0.012, 0.15]} radius={0.005} color="#c4982a" position={[0, 0.1, -0.206]} outline={0} />
      <Part color="#24407a" position={[0, 0.205, -0.2]} outline={OUTLINE.small}>
        <torusGeometry args={[0.03, 0.007, 6, 14, Math.PI]} />
      </Part>
      {[1, -1].map((s) => (
        <Strap key={s} x={s * 0.118} width={0.042} color="#24407a" bottom={-0.12} />
      ))}
    </group>
  )
}

/** Hoodie drawstrings; the hood itself is cloth and belongs to the body. */
function Drawstrings() {
  return (
    <group name="dangle" position={[0, 0.225, 0.105]}>
      {[1, -1].map((s) => (
        <group key={s} position={[s * 0.034, 0, 0]} rotation={[-0.3, 0, 0]}>
          <Part color="#e9ebef" position={[0, -0.07, 0.016]} outline={0}>
            <capsuleGeometry args={[0.0045, 0.12, 3, 6]} />
          </Part>
          <Part color="#38d6e0" position={[0, -0.138, 0.016]} outline={0}>
            <capsuleGeometry args={[0.006, 0.012, 3, 6]} />
          </Part>
        </group>
      ))}
    </group>
  )
}

export function ChestAccessories({ outfit }: { outfit: Outfit }) {
  return (
    <>
      <Show when={has(outfit, 'lanyard')}>
        <Lanyard />
      </Show>
      <Show when={has(outfit, 'harness')}>
        <Harness />
      </Show>
      <Show when={has(outfit, 'variometer')}>
        <Variometer />
      </Show>
      <Show when={has(outfit, 'tie')}>
        <Tie />
      </Show>
      <Show when={has(outfit, 'badge')}>
        <Badge />
      </Show>
      <Show when={has(outfit, 'backpack')}>
        <Backpack />
      </Show>
      <Show when={has(outfit, 'hood')}>
        <Drawstrings />
      </Show>
    </>
  )
}

// ---------- hands ----------
// The grip sits in the hollow of a half-closed hand: fingers hang down (-y), thumb forward (+z).

function Scanner() {
  return (
    <group position={[0, 0.004, 0.006]} rotation={[0.25, 0, 0]}>
      {/* handle, through the fingers */}
      <Block size={[0.03, 0.04, 0.13]} radius={0.012} color="#2b2b2b" position={[0, 0, 0]} outline={OUTLINE.small} />
      {/* head, pointing down and ahead */}
      <Block size={[0.05, 0.12, 0.052]} radius={0.015} color="#3a3d42" position={[0, -0.03, 0.078]} rotation={[-0.35, 0, 0]} outline={OUTLINE.small} />
      <Block size={[0.036, 0.008, 0.032]} radius={0.003} color="#ff3b3b" position={[0, -0.087, 0.098]} rotation={[-0.35, 0, 0]} outline={0} />
      <Block size={[0.052, 0.034, 0.054]} radius={0.01} color="#ff8a1f" position={[0, 0.012, 0.064]} rotation={[-0.35, 0, 0]} outline={0} />
    </group>
  )
}

function Notebook() {
  return (
    <group position={[-0.012, 0.035, 0.03]} rotation={[0.12, 0, 0]}>
      <Block size={[0.024, 0.19, 0.145]} radius={0.007} color="#2d4fbf" outline={OUTLINE.small} />
      <Block size={[0.018, 0.182, 0.142]} radius={0.004} color="#fffefa" position={[0, 0, 0.004]} outline={0} />
      <Block size={[0.026, 0.19, 0.008]} radius={0.003} color="#ffd34d" position={[0, 0, 0.045]} outline={0} />
    </group>
  )
}

export function HandItem({ outfit, side }: { outfit: Outfit; side: 1 | -1 }) {
  return side === -1 ? (
    <Show when={has(outfit, 'scanner')}>
      <Scanner />
    </Show>
  ) : (
    <Show when={has(outfit, 'backpack')}>
      <Notebook />
    </Show>
  )
}
