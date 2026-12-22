// The shops the terminal can go to. The visitor may change it at the terminal wall; without a
// choice it is the bakery. Each is a merchant PEP serves, with its own people behind the counter.

import { useVisit, visit } from '../../visit'
import { ball, box, capsule, chip, cylinder, type Piece } from './pieces'
import { BRICK, CORAL, CREAM, LEAF, NAVY, PAPER } from './palette'

export interface Shop {
  name: string
  awning: string
  /** Goods on the counter and the shelf, relative to the middle of the counter top. */
  goods: () => Piece[]
}

const KEY_STEEL = '#c9d3dc'
const CRUST = '#c98244'
const SHELF_Y = 0.85
const SHELF_Z = -1.35

const shelf = () => box([2.7, 0.08, 0.36], BRICK, { at: [-0.3, SHELF_Y - 0.04, SHELF_Z], radius: 0.02 })

const loaf = (x: number, y: number, z: number, size = 1) => [
  capsule(0.13 * size, 0.3 * size, CRUST, { at: [x, y + 0.11 * size, z], turn: [0, 0, Math.PI / 2] }),
  ...[-0.12, 0, 0.12].map((d) => chip([0.03, 0.02, 0.16 * size], CREAM, { at: [x + d * size, y + 0.235 * size, z], turn: [0, 0.5, 0] })),
]

const book = (x: number, y: number, z: number, height: number, color: string) => [
  box([0.11, height, 0.26], color, { at: [x, y + height / 2, z], radius: 0.015 }),
  chip([0.07, 0.03, 0.01], PAPER, { at: [x, y + height * 0.75, z + 0.132] }),
]

const cup = (x: number, y: number, z: number, color: string) => [
  cylinder(0.11, 0.08, 0.18, color, { at: [x, y + 0.1, z] }),
  cylinder(0.16, 0.16, 0.025, PAPER, { at: [x, y + 0.012, z] }),
  cylinder(0.09, 0.09, 0.01, '#5b3a28', { at: [x, y + 0.19, z], ink: false }),
]

const pot = (x: number, y: number, z: number, bloom: string) => [
  cylinder(0.13, 0.09, 0.2, BRICK, { at: [x, y + 0.1, z] }),
  ball(0.15, LEAF, { at: [x, y + 0.29, z] }),
  ...[-0.1, 0.02, 0.11].map((d, i) => ball(0.07, bloom, { at: [x + d, y + 0.38 + (i % 2) * 0.07, z + 0.08] })),
]

const BLUE = '#5f86d8'
const PLUM = '#8a5a9e'
const spines = [CORAL, BLUE, PAPER, PLUM, NAVY]

export const SHOPS: Shop[] = [
  {
    name: 'Bakery',
    awning: CORAL,
    goods: () => [
      shelf(),
      ...[-1.3, -0.75, -0.2, 0.35, 0.8].flatMap((x) => loaf(x, SHELF_Y, SHELF_Z, 0.9)),
      ...loaf(-1.15, 0.03, 0),
      ...loaf(-0.7, 0.03, 0.05),
      ...loaf(-0.92, 0.23, 0.02),
      box([1.05, 0.05, 0.42], NAVY, { at: [-0.92, 0.025, 0.02], radius: 0.02 }),
    ],
  },
  {
    name: 'Books',
    awning: BLUE,
    goods: () => [
      shelf(),
      ...Array.from({ length: 16 }, (_, i) => book(-1.4 + i * 0.145, SHELF_Y, SHELF_Z, 0.34 + ((i * 5) % 4) * 0.04, spines[(i * 3) % 5])).flat(),
      ...[0, 1, 2, 3].map((i) => box([0.42, 0.09, 0.32], spines[i], { at: [-0.95 + (i % 2) * 0.04, 0.05 + i * 0.095, 0], turn: [0, i * 0.12, 0], radius: 0.015 })),
    ],
  },
  {
    name: 'Café',
    awning: PLUM,
    goods: () => [
      shelf(),
      ...[-1.25, -0.8, -0.35, 0.1, 0.55].flatMap((x, i) => cup(x, SHELF_Y, SHELF_Z, i % 2 ? CORAL : PAPER)),
      box([0.55, 0.48, 0.36], NAVY, { at: [-1.1, 0.25, 0], radius: 0.05 }),
      chip([0.34, 0.06, 0.02], KEY_STEEL, { at: [-1.1, 0.36, 0.19] }),
      cylinder(0.03, 0.03, 0.1, KEY_STEEL, { at: [-1.1, 0.24, 0.21], ink: false }),
      ...cup(-0.6, 0, 0.03, CORAL),
    ],
  },
  {
    name: 'Flowers',
    awning: '#e2809c',
    goods: () => [
      shelf(),
      ...[-1.25, -0.75, -0.25, 0.25, 0.75].flatMap((x, i) => pot(x, SHELF_Y, SHELF_Z, ['#e2809c', PAPER, CORAL][i % 3])),
      ...pot(-1.15, 0, 0, CORAL),
      ...pot(-0.72, 0, 0.03, '#e2809c'),
    ],
  },
]

const KEY = 'pep-shop'

/** The shop the visitor chose, or the bakery. */
export const useShop = () => SHOPS[Number(useVisit(KEY) ?? 0)]

export function nextShop() {
  visit.set(KEY, (Number(visit.get(KEY) ?? 0) + 1) % SHOPS.length)
}
