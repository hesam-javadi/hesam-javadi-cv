// What stands behind the walk: a Tehran street just after sunrise, with the mountains that
// lead into the next area. An impression of the city, not of the company's offices.

import { Shape } from 'three'
import { OUTLINE } from '../../character/toon'
import { zones } from '../../conductor/timeline'
import Backdrop from '../Backdrop'
import { Batch } from './Batch'
import { ball, chip, cylinder, flat } from './pieces'
import { GROUND, HOUSES, LEAF, MOUNTAIN, PAPER } from './palette'

const outline = (points: [number, number][]) => {
  const s = new Shape()
  points.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)))
  s.closePath()
  return s
}

const PEAKS: [number, number][] = [
  [-11, 8.5],
  [0, 10],
  [11, 11],
  [24, 10.4],
]

const mountains = () => [
  flat(
    outline([[-22, -1], [-16, 6], [-11, 8.5], [-6, 6.5], [0, 10], [5, 7.4], [11, 11], [17, 8], [24, 10.4], [30, 7], [38, 9], [48, -1]]),
    MOUNTAIN,
    { at: [0, -1, -26] },
  ),
  ...PEAKS.map(([x, y]) =>
    flat(outline([[x - 1.9, y - 1.3], [x, y + 0.05], [x + 1.8, y - 1.2], [x + 0.7, y - 1], [x, y - 1.5], [x - 0.8, y - 1]]), PAPER, { at: [0, -1, -25.9] }),
  ),
]

const WINDOW = '#c98f6c'
const LIT = '#ffe2a6'

const houses = () =>
  Array.from({ length: 18 }, (_, n) => {
    const height = 2.6 + ((n * 53) % 7) * 0.42
    const x = -8 + n * 2.25
    const floors = Math.floor((height - 0.7) / 0.85)
    return [
      chip([2.1, height, 0.5], HOUSES[n % 2], { at: [x, height / 2, -9] }),
      chip([2.2, 0.1, 0.6], WINDOW, { at: [x, height, -9] }),
      ...Array.from({ length: floors * 2 }, (_, i) =>
        chip([0.42, 0.46, 0.04], (n * 7 + i * 3) % 5 === 0 ? LIT : WINDOW, { at: [x + (i % 2 ? 0.48 : -0.48), height - 0.65 - Math.floor(i / 2) * 0.85, -8.74] }),
      ),
    ]
  }).flat()

const trees = () =>
  [4.2, 26.4].flatMap((x) => [
    cylinder(0.13, 0.18, 2.4, '#8a6a4a', { at: [x, 1.2, -5.4] }, 8),
    ball(1, LEAF, { at: [x, 3.1, -5.4] }),
    ball(0.65, LEAF, { at: [x + 0.7, 2.7, -5.2] }),
    ball(0.55, LEAF, { at: [x - 0.7, 2.75, -5.1] }),
  ])

/** World x. The street comes out of the mist here; its cut end would hang in the sky beside About. */
const STREET_BEGINS: [number, number] = [zones.pasargad.origin[0] - 8.5, zones.pasargad.origin[0] - 1.5]

export default function Street() {
  return (
    <group>
      {/* All three can be seen from About and from Parbaz, so they come and go with his steps. */}
      <Backdrop zone="pasargad" mist={[-2, 2.5]}>
        <Batch make={mountains} outline={0} glow />
      </Backdrop>
      <Backdrop zone="pasargad" mist={[-2, -1]} begin={STREET_BEGINS}>
        <Batch make={houses} outline={0} glow />
        <mesh position={[13, -0.04, -5.4]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[44, 8.6]} />
          <meshBasicMaterial color={GROUND} />
        </mesh>
      </Backdrop>
      <Batch make={trees} outline={OUTLINE.prop} />
    </group>
  )
}
