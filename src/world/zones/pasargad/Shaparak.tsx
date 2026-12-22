// Registering with Shaparak, the national card network: twelve payment companies' lines run
// into it, one of them PEP's, and three run on to the banks. The registration is sent, comes
// back once, and goes through on the second try.

import { useRef } from 'react'
import { MathUtils, Shape, Vector3, type Group } from 'three'
import { OUTLINE } from '../../character/toon'
import { Block, Label } from '../kit'
import { useZoneFrame } from '../slot'
import { Batch } from './Batch'
import { box, chip, cylinder, plate, ring } from './pieces'
import { LABELS } from './labels'
import { travellerPosition } from './layout'
import { CORAL, CREAM, DONE, NAVY, PAPER, WAITING } from './palette'
import { eased, walked } from './progress'

const { lerp } = MathUtils
const CENTER = [14, 1.95] as const
const LINES_X = 11.7
/** Which of the twelve lines is PEP's. */
const PEP_LINE = 6
const lineY = (i: number) => 0.25 + i * 0.29
const BANKS_Y = [0.65, 1.85, 3.05]

function line(x: number, y: number, color: string, width: number) {
  const dx = CENTER[0] - x
  const dy = CENTER[1] - y
  return chip([Math.hypot(dx, dy), width, width], color, { at: [x + dx / 2, y + dy / 2, -3.12], turn: [0, 0, Math.atan2(dy, dx)] })
}

const lines = () => [
  ...Array.from({ length: 12 }, (_, i) => line(LINES_X, lineY(i), i === PEP_LINE ? DONE : '#b9b4c4', i === PEP_LINE ? 0.11 : 0.05)),
  ...BANKS_Y.map((y) => line(16.4, y + 0.1, '#7f8aa3', 0.08)),
]

const roof = () => {
  const s = new Shape()
  s.moveTo(-0.5, 0)
  s.lineTo(0.5, 0)
  s.lineTo(0, 0.32)
  s.closePath()
  return s
}

const station = () => [
  ring(1, 0.16, NAVY, { at: [...CENTER, -2.95] }),
  cylinder(0.95, 0.95, 0.06, CREAM, { at: [...CENTER, -3.03], turn: [Math.PI / 2, 0, 0], ink: false }, 32),
  box([0.3, 1.1, 0.3], NAVY, { at: [14, 0.4, -3.05] }),
  ...BANKS_Y.flatMap((y) => [
    box([0.9, 0.1, 0.3], CREAM, { at: [16.5, y - 0.26, -3], radius: 0.02 }),
    box([0.9, 0.1, 0.3], CREAM, { at: [16.5, y + 0.18, -3], radius: 0.02 }),
    ...[-0.3, 0, 0.3].map((c) => box([0.13, 0.36, 0.2], CREAM, { at: [16.5 + c, y - 0.04, -3], radius: 0.02 })),
    plate(roof(), 0.3, NAVY, { at: [16.5, y + 0.23, -3.15] }),
  ]),
]

const bar = () => [box([1.8, 0.24, 0.14], CORAL)]
const envelope = () => [
  box([0.42, 0.28, 0.06], PAPER, { radius: 0.02 }),
  ...[-1, 1].map((s) => chip([0.23, 0.025, 0.01], NAVY, { at: [s * 0.1, 0.045, 0.034], turn: [0, 0, s * 0.62] })),
]
const approval = () => [
  cylinder(0.2, 0.2, 0.07, DONE, { turn: [Math.PI / 2, 0, 0] }, 22),
  chip([0.05, 0.13, 0.02], PAPER, { at: [-0.06, -0.025, 0.045], turn: [0, 0, 0.8] }),
  chip([0.05, 0.23, 0.02], PAPER, { at: [0.045, 0.015, 0.045], turn: [0, 0, -0.6] }),
]

const goal = new Vector3()

export default function Shaparak() {
  const arm = useRef<Group>(null)
  const letter = useRef<Group>(null)
  const badge = useRef<Group>(null)
  const pending = useRef<Group>(null)
  const approved = useRef<Group>(null)
  useZoneFrame(({ clock }) => {
    if (!arm.current || !letter.current || !badge.current || !pending.current || !approved.current) return
    const firstTry = walked(12.2, 12.9) - walked(12.9, 13.4)
    const secondTry = eased(13.5, 14.2)
    const answer = walked(14.2, 14.7)
    arm.current.rotation.z = lerp(0.9, 0, eased(13.2, 13.7))
    const along = secondTry > 0 ? secondTry : firstTry * 0.52
    letter.current.position.set(lerp(LINES_X, CENTER[0], along), lerp(lineY(PEP_LINE), CENTER[1], along), -2.65)
    letter.current.visible = answer <= 0
    // The approval flies to wherever the terminal is.
    badge.current.visible = answer > 0 && answer < 1
    if (badge.current.visible) {
      travellerPosition(goal, clock.elapsedTime)
      badge.current.position.set(...CENTER, -2.65).lerp(goal, MathUtils.smoothstep(answer, 0, 1))
      badge.current.position.y += Math.sin(answer * Math.PI) * 0.35
    }
    approved.current.visible = answer > 0
    pending.current.visible = answer <= 0
  })
  return (
    <group>
      <Batch make={lines} outline={0} glow />
      <Batch make={station} outline={OUTLINE.prop} />
      <group ref={arm} position={[...CENTER, -2.86]}>
        <Batch make={bar} />
      </group>
      <group ref={letter}>
        <Batch make={envelope} />
      </group>
      <group ref={badge} visible={false}>
        <Batch make={approval} />
      </group>
      <group position={[14, 3.47, -2.8]}>
        <group ref={pending}>
          <Block size={[2.2, 0.92, 0.1]} color={WAITING} outline={OUTLINE.prop} />
          <Label ink position={[0, -0.29, 0.08]} fontSize={0.19}>
            {LABELS.pending}
          </Label>
        </group>
        <group ref={approved} visible={false}>
          <Block size={[2.2, 0.92, 0.1]} color={DONE} outline={OUTLINE.prop} />
          <Label ink position={[0, -0.29, 0.08]} fontSize={0.19}>
            {LABELS.approved}
          </Label>
        </group>
        <Label ink position={[0, 0.25, 0.08]} fontSize={0.28}>
          {LABELS.network}
        </Label>
        <Label ink position={[0, 0, 0.08]} fontSize={0.16}>
          {LABELS.networkKind}
        </Label>
      </group>
    </group>
  )
}
