// Outfit accessories, mounted inside the joint they belong to so they inherit its motion.
// Head items live in the head slot (origin = skull center; drawn for a skull of radius 0.34, the
// slot narrows them to fit his head), chest items
// in the chest slot (origin = chest joint; the torso box spans y -0.19..0.31, x ±0.25,
// z ±0.16), and hand items in each hand's grip.

import type { ReactNode } from 'react'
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

/** A sleeveless shell over the torso with an open front that shows the shirt underneath. */
function OpenVest({ color, inner, trim, stripes }: { color: string; inner: string; trim?: string; stripes?: string }) {
  return (
    <group>
      <Block size={[0.535, 0.47, 0.35]} radius={0.14} color={color} position={[0, 0.05, 0]} />
      <Block size={[0.13, 0.4, 0.02]} radius={0.01} color={inner} position={[0, 0.07, 0.175]} outline={0} />
      {trim && (
        <>
          <Block size={[0.025, 0.42, 0.02]} radius={0.008} color={trim} position={[0.075, 0.07, 0.178]} outline={0} />
          <Block size={[0.025, 0.42, 0.02]} radius={0.008} color={trim} position={[-0.075, 0.07, 0.178]} outline={0} />
        </>
      )}
      {stripes &&
        [-0.06, 0.1].map((y) => (
          <group key={y}>
            <Block size={[0.17, 0.04, 0.02]} radius={0.01} color={stripes} position={[0.17, y, 0.172]} outline={0} />
            <Block size={[0.17, 0.04, 0.02]} radius={0.01} color={stripes} position={[-0.17, y, 0.172]} outline={0} />
            <Block size={[0.5, 0.04, 0.02]} radius={0.01} color={stripes} position={[0, y, -0.172]} outline={0} />
          </group>
        ))}
    </group>
  )
}

function Overshirt() {
  return (
    <group>
      {/* the white tee showing between the open navy overshirt */}
      <Block size={[0.15, 0.44, 0.02]} radius={0.01} color="#ffffff" position={[0, 0.06, 0.162]} outline={OUTLINE.small} />
      {[1, -1].map((s) => (
        <group key={s}>
          <Block size={[0.1, 0.05, 0.03]} radius={0.012} color="#2b4d74" position={[s * 0.1, 0.27, 0.15]} rotation={[0.3, 0, s * -0.6]} />
          <Block size={[0.06, 0.07, 0.012]} radius={0.006} color="#2b4d74" position={[s * 0.15, 0.13, 0.168]} outline={0} />
        </group>
      ))}
    </group>
  )
}

function Lanyard() {
  return (
    <group>
      {[1, -1].map((s) => (
        <Block key={s} size={[0.022, 0.3, 0.012]} radius={0.006} color="#3fd0a6" position={[s * 0.05, 0.16, 0.176]} rotation={[0, 0, s * 0.32]} outline={0} />
      ))}
      <group position={[0, -0.03, 0.182]} rotation={[0.04, 0, -0.05]}>
        <Block size={[0.13, 0.17, 0.014]} radius={0.016} color="#ffffff" />
        <Block size={[0.13, 0.04, 0.016]} radius={0.01} color="#15324f" position={[0, 0.06, 0.001]} outline={0} />
        <Block size={[0.05, 0.05, 0.016]} radius={0.012} color="#f2c14e" position={[-0.03, -0.01, 0.002]} outline={0} />
        <Block size={[0.05, 0.012, 0.016]} radius={0.004} color="#9aa6b2" position={[0.03, -0.0, 0.002]} outline={0} />
        <Block size={[0.05, 0.012, 0.016]} radius={0.004} color="#9aa6b2" position={[0.03, -0.03, 0.002]} outline={0} />
      </group>
    </group>
  )
}

function Harness() {
  const strap = '#1f2a36'
  return (
    <group>
      {/* shoulder straps over the jacket, front and back */}
      {[1, -1].map((s) => (
        <group key={s}>
          <Block size={[0.06, 0.48, 0.02]} radius={0.01} color={strap} position={[s * 0.12, 0.05, 0.172]} outline={0} />
          <Block size={[0.06, 0.48, 0.02]} radius={0.01} color={strap} position={[s * 0.12, 0.05, -0.172]} outline={0} />
          <Block size={[0.07, 0.03, 0.34]} radius={0.01} color={strap} position={[s * 0.15, 0.3, 0]} outline={0} />
          {/* carabiners where the risers clip in */}
          <Part color="#c9ced8" position={[s * 0.24, -0.16, 0.05]} rotation={[0, Math.PI / 2, 0]} outline={OUTLINE.small}>
            <torusGeometry args={[0.04, 0.012, 6, 14]} />
          </Part>
        </group>
      ))}
      {/* chest strap with buckle */}
      <Block size={[0.4, 0.05, 0.02]} radius={0.012} color={strap} position={[0, 0.08, 0.176]} outline={0} />
      <Block size={[0.07, 0.07, 0.03]} radius={0.012} color="#ff7a59" position={[0, 0.08, 0.182]} />
      {/* seat pod and back protector */}
      <Block size={[0.48, 0.66, 0.2]} radius={0.09} color="#2b3846" position={[0, -0.14, -0.25]} />
      <Block size={[0.5, 0.06, 0.21]} radius={0.02} color="#ff7a59" position={[0, 0.14, -0.25]} outline={0} />
    </group>
  )
}

function Variometer() {
  return (
    <group position={[-0.12, 0.2, 0.19]} rotation={[-0.15, 0, 0]}>
      <Block size={[0.12, 0.085, 0.035]} radius={0.016} color="#f4f5f7" />
      <Block size={[0.085, 0.05, 0.01]} radius={0.006} color="#1f2a36" position={[0, 0.005, 0.02]} outline={0} />
      <Block size={[0.05, 0.012, 0.012]} radius={0.004} color="#3fd0a6" position={[0, 0.012, 0.026]} outline={0} />
    </group>
  )
}

function TraderJacket() {
  return (
    <group>
      <OpenVest color="#1fbf75" inner="#d8e8fb" trim="#ffffff" />
      {/* badge with a floor number block */}
      <Block size={[0.11, 0.075, 0.02]} radius={0.012} color="#ffffff" position={[0.15, 0.17, 0.182]} />
      <Block size={[0.07, 0.025, 0.022]} radius={0.006} color="#1c1f26" position={[0.15, 0.17, 0.188]} outline={0} />
    </group>
  )
}

function Tie() {
  return (
    <group position={[0, 0.0, 0.19]} rotation={[0, 0, 0.08]}>
      <Block size={[0.055, 0.05, 0.03]} radius={0.012} color="#b4233a" position={[0, 0.25, 0]} />
      <Block size={[0.07, 0.3, 0.02]} radius={0.02} color="#b4233a" position={[0.006, 0.07, 0]} rotation={[0, 0, 0.04]} />
    </group>
  )
}

function HiVis() {
  return <OpenVest color="#ff8a1f" inner="#8e9aa6" stripes="#e6ecf1" />
}

function Backpack() {
  return (
    <group>
      <Block size={[0.4, 0.44, 0.2]} radius={0.09} color="#ffd34d" position={[0, 0.04, -0.27]} />
      <Block size={[0.3, 0.18, 0.06]} radius={0.05} color="#24407a" position={[0, -0.06, -0.385]} />
      {[1, -1].map((s) => (
        <Block key={s} size={[0.055, 0.42, 0.02]} radius={0.01} color="#24407a" position={[s * 0.13, 0.06, 0.172]} outline={0} />
      ))}
    </group>
  )
}

function Hood() {
  return (
    <group>
      {/* the hood resting down behind the neck */}
      <Part color="#2c3242" position={[0, 0.3, -0.07]} rotation={[Math.PI / 2 + 0.4, 0, 0]} scale={[1.15, 1, 1]} outline={OUTLINE.body}>
        <torusGeometry args={[0.15, 0.075, 10, 22]} />
      </Part>
      {[1, -1].map((s) => (
        <Part key={s} color="#e9ebef" position={[s * 0.05, 0.13, 0.18]} outline={0}>
          <cylinderGeometry args={[0.009, 0.009, 0.2, 5]} />
        </Part>
      ))}
      <Block size={[0.3, 0.12, 0.03]} radius={0.03} color="#232838" position={[0, -0.12, 0.165]} />
    </group>
  )
}

export function ChestAccessories({ outfit }: { outfit: Outfit }) {
  return (
    <>
      <Show when={has(outfit, 'overshirt')}>
        <Overshirt />
      </Show>
      <Show when={has(outfit, 'lanyard')}>
        <Lanyard />
      </Show>
      <Show when={has(outfit, 'harness')}>
        <Harness />
      </Show>
      <Show when={has(outfit, 'variometer')}>
        <Variometer />
      </Show>
      <Show when={has(outfit, 'traderJacket')}>
        <TraderJacket />
      </Show>
      <Show when={has(outfit, 'tie')}>
        <Tie />
      </Show>
      <Show when={has(outfit, 'hivis')}>
        <HiVis />
      </Show>
      <Show when={has(outfit, 'backpack')}>
        <Backpack />
      </Show>
      <Show when={has(outfit, 'hood')}>
        <Hood />
      </Show>
    </>
  )
}

// ---------- hands ----------

function Scanner() {
  return (
    <group rotation={[-0.4, 0, 0]}>
      <Block size={[0.07, 0.07, 0.2]} radius={0.025} color="#2b2b2b" position={[0, 0.03, 0.06]} />
      <Block size={[0.06, 0.12, 0.06]} radius={0.02} color="#2b2b2b" position={[0, -0.03, -0.01]} rotation={[0.3, 0, 0]} />
      <Block size={[0.05, 0.04, 0.01]} radius={0.008} color="#ff3b3b" position={[0, 0.03, 0.165]} outline={0} />
      <Block size={[0.072, 0.03, 0.08]} radius={0.01} color="#ff8a1f" position={[0, 0.07, 0.06]} outline={0} />
    </group>
  )
}

function Notebook() {
  return (
    <group rotation={[0.2, 0, 0.1]} position={[0, -0.02, 0]}>
      <Block size={[0.04, 0.24, 0.18]} radius={0.012} color="#2d4fbf" />
      <Block size={[0.03, 0.22, 0.17]} radius={0.008} color="#fffefa" position={[0.012, 0, 0]} outline={0} />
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
