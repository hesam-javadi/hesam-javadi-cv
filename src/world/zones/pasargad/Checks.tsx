// The three checks a merchant goes through, on three keys of a giant keypad. Two halves of a
// jigsaw lock together over each key as he reaches it, and the key turns green.

import { useRef } from 'react'
import { MathUtils, Shape, type Group } from 'three'
import { OUTLINE } from '../../character/toon'
import { Block, Label } from '../kit'
import { useZoneFrame } from '../slot'
import { Batch } from './Batch'
import { box, chip, cylinder, plate, type Piece } from './pieces'
import { LABELS } from './labels'
import { CHECK_X } from './layout'
import { BRICK, CORAL, CREAM, DONE, KEY, LEAF, NAVY, PAPER, WAITING } from './palette'
import { eased, hesamX, walked } from './progress'

const W = 0.3
const H = 0.43
const KNOB = 0.13

/** The left half has the socket on its right edge. */
function socketHalf() {
  const s = new Shape()
  s.moveTo(-W, -H)
  s.lineTo(W, -H)
  s.lineTo(W, -KNOB)
  s.absarc(W, 0, KNOB, -Math.PI / 2, Math.PI / 2, true)
  s.lineTo(W, H)
  s.lineTo(-W, H)
  s.closePath()
  return s
}

/** The right half has the knob on its left edge. */
function knobHalf() {
  const s = new Shape()
  s.moveTo(-W, -H)
  s.lineTo(W, -H)
  s.lineTo(W, H)
  s.lineTo(-W, H)
  s.lineTo(-W, KNOB)
  s.absarc(-W, 0, KNOB, Math.PI / 2, Math.PI * 1.5, false)
  s.closePath()
  return s
}

function triangle(width: number, height: number) {
  const s = new Shape()
  s.moveTo(-width / 2, 0)
  s.lineTo(width / 2, 0)
  s.lineTo(0, height)
  s.closePath()
  return s
}

// The drawings, each centred on its half. Their faces sit just proud of the piece.
const Z = 0.1
const dot = (radius: number, color: string, x: number, y: number, z = Z): Piece =>
  cylinder(radius, radius, 0.03, color, { at: [x, y, z], turn: [Math.PI / 2, 0, 0], ink: false }, 20)

const phone = () => [chip([0.24, 0.46, 0.03], NAVY, { at: [-0.07, 0, Z] }), chip([0.19, 0.33, 0.03], PAPER, { at: [-0.07, 0.02, Z + 0.01] }), dot(0.02, PAPER, -0.07, -0.19, Z + 0.01)]
const idCard = () => [
  chip([0.4, 0.3, 0.03], NAVY, { at: [0.05, 0, Z] }),
  chip([0.36, 0.26, 0.03], PAPER, { at: [0.05, 0, Z + 0.01] }),
  dot(0.045, NAVY, -0.05, 0.04, Z + 0.02),
  chip([0.12, 0.05, 0.03], NAVY, { at: [-0.05, -0.05, Z + 0.02] }),
  ...[0.05, -0.01, -0.07].map((y) => chip([0.13, 0.025, 0.03], NAVY, { at: [0.13, y, Z + 0.02] })),
]
const slip = () => [
  chip([0.32, 0.46, 0.03], PAPER, { at: [-0.07, 0, Z] }),
  chip([0.2, 0.05, 0.03], NAVY, { at: [-0.07, 0.14, Z + 0.01] }),
  ...[0.04, -0.04, -0.12].map((y, i) => chip([i === 2 ? 0.14 : 0.24, 0.025, 0.03], NAVY, { at: [i === 2 ? -0.12 : -0.07, y, Z + 0.01] })),
]
const bank = () => [
  chip([0.42, 0.05, 0.03], NAVY, { at: [0.05, -0.17, Z] }),
  ...[-0.14, 0, 0.14].map((x) => chip([0.06, 0.2, 0.03], NAVY, { at: [0.05 + x, -0.05, Z] })),
  plate(triangle(0.46, 0.17), 0.03, NAVY, { at: [0.05, 0.07, Z - 0.015], ink: false }),
]
const pin = () => [
  dot(0.13, PAPER, -0.08, 0.07),
  plate(triangle(0.2, 0.26), 0.03, PAPER, { at: [-0.08, 0.03, Z - 0.015], turn: [0, 0, Math.PI], ink: false }),
  dot(0.05, CORAL, -0.08, 0.07, Z + 0.01),
]
const house = () => [
  chip([0.3, 0.22, 0.03], PAPER, { at: [0.05, -0.09, Z] }),
  plate(triangle(0.44, 0.2), 0.03, BRICK, { at: [0.05, 0.02, Z - 0.01], ink: false }),
  chip([0.08, 0.14, 0.03], NAVY, { at: [0.05, -0.13, Z + 0.01] }),
]

const half = (shape: () => Shape, color: string, drawing: () => Piece[]) => () => [plate(shape(), 0.1, color), ...drawing()]
const PIECES = [
  { left: half(socketHalf, '#7fb2ff', phone), right: half(knobHalf, CREAM, idCard) },
  { left: half(socketHalf, WAITING, slip), right: half(knobHalf, '#ffffff', bank) },
  { left: half(socketHalf, CORAL, pin), right: half(knobHalf, LEAF, house) },
]

function Check({ index }: { index: number }) {
  const left = useRef<Group>(null)
  const right = useRef<Group>(null)
  const key = useRef<Group>(null)
  const passed = useRef<Group>(null)
  const x = CHECK_X[index]
  useZoneFrame(() => {
    if (!left.current || !right.current || !key.current || !passed.current) return
    const lock = eased(x - 0.8, x - 0.1)
    const apart = MathUtils.lerp(0.52, W, lock)
    left.current.position.x = -apart
    left.current.rotation.z = (1 - lock) * 0.18
    right.current.position.x = apart
    right.current.rotation.z = (lock - 1) * 0.18
    key.current.position.y = 0.93 - 0.05 * walked(x - 0.6, x - 0.4) * (1 - walked(x + 0.4, x + 0.6))
    passed.current.visible = hesamX() >= x - 0.1
  })
  const { title, detail } = LABELS.checks[index]
  return (
    <group position={[x, 0, 0]}>
      <group ref={key}>
        <Block size={[1.3, 0.12, 1.5]} radius={0.06} color={KEY} outline={OUTLINE.small} />
        <group ref={passed}>
          <Block size={[1.16, 0.03, 1.32]} radius={0.01} color={DONE} position={[0, 0.056, 0]} outline={0} />
        </group>
      </group>
      <group position={[0, 2.55, -2.2]}>
        <group ref={left}>
          <Batch make={PIECES[index].left} />
        </group>
        <group ref={right}>
          <Batch make={PIECES[index].right} />
        </group>
        <Label ink position={[0, detail ? 0.94 : 0.82, 0]} fontSize={0.2}>
          {title}
        </Label>
        {detail && (
          <Label ink position={[0, 0.7, 0]} fontSize={0.17}>
            {detail}
          </Label>
        )}
      </group>
    </group>
  )
}

const platform = () => [
  box([4.6, 0.9, 2.2], NAVY, { at: [8.6, 0.45, 0], radius: 0.12 }),
  // Plaques, so the words stay clear of the houses behind them.
  ...CHECK_X.map((x) => box([1.4, 0.58, 0.05], CREAM, { at: [x, 3.37, -2.26], radius: 0.02 })),
]

export default function Checks() {
  return (
    <group>
      <Batch make={platform} outline={OUTLINE.prop} />
      {CHECK_X.map((x, i) => (
        <Check key={x} index={i} />
      ))}
    </group>
  )
}
