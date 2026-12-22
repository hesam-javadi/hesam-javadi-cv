// Growing up. `age` runs from 0 (the schoolboy) to 1 (Hesam today). The child is the same model with
// other measurements, so any age between the two is a real figure and nothing is swapped on the way:
// - his whole body is smaller, with shorter limbs, narrower shoulders and a head that is already
//   nearly full size, as children's are;
// - his face is rounder, with a shorter jaw, a small nose and big eyes, and no beard yet;
// - his hair falls over his forehead instead of being swept back.
// Shapes that change carry both versions and are blended only while he is actually growing.

import { MathUtils, type BufferAttribute, type BufferGeometry, type Mesh, type Object3D } from 'three'
import { HEAD_C } from './face'
import { HEAD_SCALE, HEAD_Y, SHOULDER } from './rig'

const mix = MathUtils.lerp
const step = MathUtils.smoothstep

const CHILD = { body: 0.62, head: 1.46, leg: 0.84, arm: 0.9, shoulders: 0.86, neck: -0.035 }

/** His size at an age, as a share of the adult's. */
export const sizeAt = (age: number) => mix(CHILD.body, 1, age)
export const legsAt = (age: number) => mix(CHILD.leg, 1, age)
export const armsAt = (age: number) => mix(CHILD.arm, 1, age)
export const widthAt = (age: number) => mix(CHILD.shoulders, 1, age)

interface Blend {
  adult: [Float32Array, Float32Array]
  child: [Float32Array, Float32Array]
  age: number
}

const arrays = (g: BufferGeometry): [Float32Array, Float32Array] => [
  (g.attributes.position.array as Float32Array).slice(),
  (g.attributes.normal.array as Float32Array).slice(),
]

/** Give an adult shape its childhood version. Both must be built with the same rows and columns. */
export function growable(adult: BufferGeometry, child: BufferGeometry) {
  adult.userData.growth = { adult: arrays(adult), child: arrays(child), age: 1 } satisfies Blend
  child.dispose()
  return adult
}

function blend(g: BufferGeometry, age: number) {
  const b = g.userData.growth as Blend | undefined
  if (!b || b.age === age) return
  b.age = age
  const targets = [g.attributes.position, g.attributes.normal] as BufferAttribute[]
  targets.forEach((attribute, n) => {
    const out = attribute.array as Float32Array
    const from = b.child[n]
    const to = b.adult[n]
    for (let i = 0; i < out.length; i++) out[i] = from[i] + (to[i] - from[i]) * age
    attribute.needsUpdate = true
  })
}

/** Heights of the mouth above the skull centre: the child's jaw is shorter. */
const MOUTH = { adult: -0.184, child: -0.15 }

/** Applies an age to one character's joints and face. */
export class Growth {
  private age = 1
  private shapes: BufferGeometry[] = []
  private part = (name: string) => {
    const node = this.root.getObjectByName(name)
    if (!node) throw new Error(`Character part missing: ${name}`)
    return node
  }

  constructor(private root: Object3D) {
    root.traverse((o) => {
      const g = (o as Mesh).geometry as BufferGeometry | undefined
      if (g?.userData.growth && !this.shapes.includes(g)) this.shapes.push(g)
    })
  }

  apply(age: number) {
    if (age === this.age) return
    this.age = age
    for (const g of this.shapes) blend(g, age)
    const { part } = this
    part('head').position.y = HEAD_Y + mix(CHILD.neck, 0, age)
    part('head').scale.setScalar(HEAD_SCALE * mix(CHILD.head, 1, age))
    part('shoulderL').position.x = SHOULDER.x * widthAt(age)
    part('shoulderR').position.x = -SHOULDER.x * widthAt(age)
    part('mouth').scale.x = mix(1.2, 1, age)
    part('mouth').position.y = HEAD_C + mix(MOUTH.child, MOUTH.adult, age)
    part('nose').scale.setScalar(mix(0.6, 1, age))
    // The face shader reads these: how big his eyes are, how heavy his brows, how far his beard is in.
    for (const side of ['L', 'R']) {
      part(`eye${side}`).scale.x = mix(1.32, 1, age)
      part(`brow${side}`).scale.y = mix(0.6, 1, age)
    }
    const beard = step(age, 0.55, 1)
    const moustache = part('moustache')
    // it comes out of the skin as it fills in
    moustache.scale.set(mix(0.8, 1, beard), mix(0.6, 1, beard), mix(0.86, 1, beard))
    moustache.visible = beard > 0.02
    part('browL').scale.z = beard
  }
}
