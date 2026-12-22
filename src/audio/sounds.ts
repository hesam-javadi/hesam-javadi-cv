// The one-shot sounds, by name. Everything tuned uses the notes of D major, the key all the
// music shares, so any sound can land on any bar of any area without clashing.

import { fm, hz, noise, tone, type Out } from './synth'

export type Surface = 'stone' | 'soft' | 'tile' | 'plastic' | 'card' | 'grass' | 'cloud' | 'glass' | 'concrete' | 'belt' | 'paper' | 'metal' | 'book' | 'wood' | 'roof'

const between = (a: number, b: number) => a + Math.random() * (b - a)

/** A soft wooden bar, like a marimba. */
const bar = (o: Out, f: number, at = 0, g = 0.25, d = 0.35) => {
  tone(o, { f, at, g, d, send: 0.15 })
  tone(o, { f: f * 3.93, at, g: g * 0.22, d: d * 0.25 })
}
/** A small clear bell. */
const bell = (o: Out, f: number, at = 0, g = 0.16, d = 0.9) => fm(o, { f, ratio: 3.5, index: 1.1, at, g, d, send: 0.35 })
/** A soft thump. */
const thump = (o: Out, f: number, g = 0.5, at = 0, d = 0.16) => tone(o, { f, f2: f * 0.45, at, g, d })

/** What a foot sounds like on each surface: heel weight, then the texture of the ground. */
const STEPS: Record<Surface, (o: Out) => void> = {
  stone: (o) => (thump(o, 150, 0.16, 0, 0.06), noise(o, { f: 1700, q: 1.2, g: 0.13, d: 0.045 })),
  soft: (o) => (thump(o, 120, 0.2, 0, 0.08), noise(o, { f: 700, q: 0.8, g: 0.1, d: 0.06 })),
  tile: (o) => (thump(o, 190, 0.12, 0, 0.05), noise(o, { f: 2600, q: 1.6, g: 0.13, d: 0.035 })),
  plastic: (o) => (tone(o, { f: 330, f2: 240, g: 0.12, d: 0.05, type: 'triangle' }), noise(o, { f: 2100, q: 2, g: 0.08, d: 0.03 })),
  card: (o) => (tone(o, { f: 260, f2: 190, g: 0.13, d: 0.07, type: 'triangle' }), noise(o, { f: 3200, q: 1, g: 0.05, d: 0.03 })),
  grass: (o) => (noise(o, { f: 3400, q: 0.7, g: 0.1, a: 0.012, d: 0.09 }), noise(o, { f: 900, q: 0.8, g: 0.08, d: 0.06 })),
  cloud: (o) => noise(o, { color: 'pink', f: 520, q: 0.6, g: 0.22, a: 0.025, d: 0.13 }),
  glass: (o) => (tone(o, { f: 1174, g: 0.045, d: 0.12, send: 0.2 }), noise(o, { f: 3600, q: 2.5, g: 0.09, d: 0.03 }), thump(o, 170, 0.12, 0, 0.05)),
  concrete: (o) => (thump(o, 130, 0.18, 0, 0.06), noise(o, { f: 1200, q: 0.9, g: 0.14, d: 0.05, send: 0.12 })),
  belt: (o) => (thump(o, 105, 0.24, 0, 0.08), noise(o, { f: 480, q: 1.4, g: 0.16, d: 0.06 })),
  paper: (o) => (noise(o, { f: 4200, q: 0.9, g: 0.09, a: 0.006, d: 0.05 }), thump(o, 140, 0.12, 0, 0.05)),
  metal: (o) => (tone(o, { f: 620, f2: 600, g: 0.05, d: 0.14, send: 0.4 }), tone(o, { f: 987, g: 0.025, d: 0.1, send: 0.4 }), noise(o, { f: 1900, q: 1.5, g: 0.11, d: 0.04, send: 0.2 })),
  book: (o) => (thump(o, 160, 0.24, 0, 0.07), noise(o, { f: 1300, q: 0.7, g: 0.08, d: 0.04 })),
  wood: (o) => (tone(o, { f: 392, f2: 350, g: 0.12, d: 0.08 }), noise(o, { f: 1500, q: 1.4, g: 0.08, d: 0.035 })),
  roof: (o) => (thump(o, 125, 0.18, 0, 0.07), noise(o, { f: 1500, q: 0.6, g: 0.13, a: 0.005, d: 0.06 })),
}

export function footstep(o: Out, surface: Surface, side: 0 | 1) {
  STEPS[surface]({ ...o, pitch: o.pitch * (side ? 1.06 : 0.97) * between(0.96, 1.04), gain: o.gain * between(0.8, 1) })
}

export function landing(o: Out, surface: Surface) {
  STEPS[surface]({ ...o, pitch: o.pitch * 0.82, gain: o.gain * 1.9 })
  if (surface !== 'cloud') thump(o, 105, 0.3, 0, 0.12)
}

const ARPEGGIO = ['D5', 'F#5', 'A5', 'D6'].map(hz)

type Sound = (o: Out) => unknown
/** Keeps the names for type checking while every entry gets its parameter type. */
const define = <K extends string>(entries: Record<K, Sound>) => entries

const catalogue = define({
  // ---------- him ----------
  jump: (o) => (tone(o, { f: 270, f2: 560, g: 0.13, a: 0.01, d: 0.16, type: 'triangle', lp: 1800 }), noise(o, { f: 900, f2: 2200, q: 0.8, g: 0.06, d: 0.12 })),
  'wing-open': (o) => (noise(o, { color: 'pink', f: 260, f2: 1300, q: 0.9, g: 0.5, a: 0.09, d: 0.32 }), thump(o, 95, 0.35, 0.1, 0.2)),
  'wing-close': (o) => noise(o, { color: 'pink', f: 1200, f2: 240, q: 0.8, g: 0.34, a: 0.03, d: 0.35 }),
  vario: (o) => tone(o, { f: 880, g: 0.055, a: 0.008, hold: 0.09, d: 0.05, lp: 2600 }),
  boop: (o) => tone(o, { f: hz('A4'), f2: hz('D5'), slide: 0.06, g: 0.2, d: 0.16, type: 'triangle', lp: 2400 }),
  giggle: (o) => [0, 0.11, 0.21, 0.32].forEach((at, i) => tone(o, { f: 520 - i * 30, f2: 610 - i * 40, slide: 0.05, at, g: 0.13, d: 0.08, type: 'triangle', lp: 1900 })),
  spin: (o) => (noise(o, { f: 500, f2: 2400, q: 1.6, g: 0.16, a: 0.12, d: 0.4 }), tone(o, { f: 300, f2: 760, at: 0.05, g: 0.08, a: 0.1, d: 0.4 })),
  cheer: (o) => [hz('D5'), hz('A5')].forEach((f, i) => bar(o, f, i * 0.1, 0.18)),
  highfive: (o) => (noise(o, { f: 1700, q: 0.7, at: 0.18, g: 0.35, d: 0.07, send: 0.2 }), thump(o, 210, 0.2, 0.18, 0.07)),
  annoyed: (o) => [0, 0.17].forEach((at, i) => tone(o, { f: 196 - i * 28, f2: 165 - i * 28, at, g: 0.14, d: 0.14, type: 'sawtooth', lp: 650 })),
  // ---------- pointer and interface ----------
  pop: (o) => (tone(o, { f: 420, f2: 900, slide: 0.05, g: 0.12, d: 0.08 }), noise(o, { f: 2600, q: 1, g: 0.05, d: 0.03 })),
  click: (o) => (tone(o, { f: hz('D6'), g: 0.05, d: 0.06, type: 'triangle' }), noise(o, { f: 3000, q: 1.5, g: 0.07, d: 0.02 })),
  start: (o) => ARPEGGIO.forEach((f, i) => bar(o, f, i * 0.07, 0.2, 0.5)),
  knock: (o) => [0, 0.12].forEach((at) => (tone(o, { f: 294, f2: 220, at, g: 0.22, d: 0.08, type: 'triangle' }), noise(o, { f: 1100, q: 1.5, at, g: 0.1, d: 0.03 }))),
  success: (o) => [hz('A5'), hz('D6')].forEach((f, i) => bell(o, f, i * 0.09, 0.12, 0.6)),
  panel: (o) => noise(o, { f: 1500, f2: 3600, q: 0.7, g: 0.055, a: 0.07, d: 0.16 }),
  year: (o) => [0, 0.06, 0.12, 0.19].forEach((at, i) => (noise(o, { f: 2400 - i * 150, q: 5, at, g: 0.12, d: 0.02 }), tone(o, { f: 740 - i * 40, at, g: 0.03, d: 0.03, type: 'square', lp: 2200 }))),
  'teleport-out': (o) => (noise(o, { f: 700, f2: 3200, q: 1, g: 0.2, a: 0.1, d: 0.25 }), tone(o, { f: 294, f2: 1174, g: 0.1, a: 0.04, d: 0.3 })),
  'teleport-in': (o) => (thump(o, 170, 0.35, 0.2, 0.14), noise(o, { color: 'pink', f: 600, q: 0.6, at: 0.2, g: 0.35, d: 0.22 }), bell(o, hz('A5'), 0.26, 0.08, 0.5)),
  ready: (o) => [hz('A5'), hz('B5')].forEach((f, i) => tone(o, { f, at: i * 0.07, g: 0.045, d: 0.12 })),
  // ---------- pick-ups ----------
  coin: (o) => (bell(o, hz('B5'), 0, 0.09, 0.12), bell(o, hz('E6'), 0.065, 0.11, 0.5)),
  star: (o) => [hz('F#5'), hz('A5'), hz('D6')].forEach((f, i) => bell(o, f, i * 0.05, 0.08, 0.7)),
  // ---------- area moments ----------
  // PEP: the card terminal's journey from the wall to its first payment.
  screen: (o) => tone(o, { f: hz('D5'), g: 0.05, hold: 0.03, d: 0.07, type: 'triangle', send: 0.2 }),
  'lift-off': (o) => (noise(o, { f: 900, q: 3, g: 0.2, d: 0.04 }), tone(o, { f: hz('A4'), f2: hz('A5'), a: 0.05, d: 0.4, g: 0.09, send: 0.25 }), bell(o, hz('D6'), 0.28, 0.06, 0.5)),
  lock: (o) => (noise(o, { f: 1900, q: 2.5, g: 0.35, d: 0.03 }), thump(o, 230, 0.22, 0, 0.06), bar(o, hz('D5'), 0.03, 0.2, 0.45)),
  send: (o) => (noise(o, { f: 700, f2: 2600, q: 1.5, g: 0.18, a: 0.08, d: 0.18 }), tone(o, { f: hz('D5'), f2: hz('A5'), a: 0.03, d: 0.2, g: 0.05 })),
  bounce: (o) => (tone(o, { f: 330, f2: 175, slide: 0.12, g: 0.2, d: 0.24, type: 'triangle', vibrato: { rate: 22, cents: 90 } }), noise(o, { f: 1000, q: 1.5, g: 0.14, d: 0.04 })),
  switch: (o) => (noise(o, { f: 480, q: 3, g: 0.3, a: 0.02, d: 0.14, send: 0.2 }), thump(o, 130, 0.35, 0.13, 0.12), tone(o, { f: 587, at: 0.13, g: 0.04, d: 0.25, send: 0.4 })),
  registered: (o) => ['D5', 'F#5', 'A5', 'D6'].forEach((n, i) => (bar(o, hz(n), i * 0.075, 0.15, 0.5), bell(o, hz(n), i * 0.075, 0.05, 0.9))),
  shutter: (o) => (Array.from({ length: 14 }, (_, i) => noise(o, { f: 750 + i * 60, q: 3, at: i * 0.045, g: 0.2, d: 0.035, send: 0.15 })), noise(o, { color: 'pink', f: 380, q: 0.8, g: 0.16, a: 0.05, hold: 0.5, d: 0.1 }), thump(o, 140, 0.3, 0.66, 0.1)),
  'set-down': (o) => (thump(o, 200, 0.25, 0, 0.07), noise(o, { f: 1300, q: 1, g: 0.08, d: 0.03 })),
  'card-tap': (o) => (noise(o, { f: 2300, q: 1.5, g: 0.16, d: 0.025 }), tone(o, { f: hz('A5'), at: 0.03, g: 0.065, hold: 0.07, d: 0.03, type: 'square', lp: 2600 })),
  light: (o) => bell(o, hz('D5'), 0, 0.07, 0.3),
  receipt: (o) => Array.from({ length: 8 }, (_, i) => noise(o, { f: i % 3 === 2 ? 1500 : 2100, q: 4, at: i * 0.05, g: 0.3, d: 0.035 })),
  paid: (o) => (bell(o, hz('A5'), 0, 0.1, 0.4), bell(o, hz('D6'), 0.1, 0.12, 0.9)),
  /** The Pay action, in step with its 2.4 seconds: tap, out to the bank, back, approved, receipt. */
  pay: (o) => {
    const later = (at: number, pitch = 1) => ({ ...o, t: o.t + at, pitch: o.pitch * pitch })
    catalogue['card-tap'](later(0))
    const route = [1, 1.122, 1.26, 1.498]
    route.forEach((p, i) => catalogue.light(later(0.3 + i * 0.24, p)))
    ;[...route].reverse().forEach((p, i) => catalogue.light(later(1.3 + i * 0.24, p)))
    catalogue.paid(later(2.3))
    catalogue.receipt(later(2.45))
  },
  'shop-change': (o) => (noise(o, { f: 1700, f2: 3300, q: 0.9, g: 0.12, a: 0.03, d: 0.1 }), bar(o, hz('F#5'), 0.06, 0.13, 0.25), bar(o, hz('B5'), 0.13, 0.13, 0.3)),
  tick: (o) => (noise(o, { f: 2800, q: 2, g: 0.12, d: 0.03 }), bar(o, hz('A5'), 0.03, 0.15, 0.25)),
  target: (o) => (thump(o, 90, 0.35, 0, 0.2), [hz('A4'), hz('D5'), hz('F#5')].forEach((f, i) => bar(o, f, 0.05 + i * 0.07, 0.15))),
  capsule: (o) => (noise(o, { f: 500, f2: 1900, q: 3, g: 0.16, a: 0.12, d: 0.3 }), thump(o, 260, 0.1, 0.42, 0.06)),
  'trade-up': (o) => [hz('D5'), hz('E5'), hz('A5')].forEach((f, i) => tone(o, { f, at: i * 0.06, g: 0.085, d: 0.12, type: 'triangle' })),
  'trade-down': (o) => [hz('A4'), hz('F#4'), hz('D4')].forEach((f, i) => tone(o, { f, at: i * 0.06, g: 0.085, d: 0.13, type: 'triangle' })),
  coins: (o) => Array.from({ length: 6 }, (_, i) => bell(o, between(2100, 3300), i * 0.045 + between(0, 0.02), 0.04, 0.18)),
  sparkle: (o) => ['A5', 'D6', 'E6', 'A6'].forEach((n, i) => bell(o, hz(n), i * 0.06, 0.055, 0.6)),
  scan: (o) => tone(o, { f: 1480, g: 0.08, hold: 0.07, d: 0.03, type: 'square', lp: 3000, send: 0.25 }),
  block: (o) => (thump(o, 240, 0.35, 0, 0.09), tone(o, { f: hz('D4'), f2: hz('D5'), slide: 0.07, g: 0.12, d: 0.14, type: 'square', lp: 1800 }), [hz('A4'), hz('D5'), hz('F#5')].forEach((f, i) => bell(o, f, 0.1 + i * 0.06, 0.09, 0.6))),
  hop: (o) => tone(o, { f: 240, f2: 480, slide: 0.08, g: 0.05, d: 0.1, send: 0.3 }),
  chalk: (o) => [0, 0.13, 0.3].forEach((at) => noise(o, { f: between(2600, 3600), q: 3, at, g: 0.07, a: 0.02, d: 0.09 })),
  page: (o) => (noise(o, { f: 1800, f2: 4600, q: 0.7, g: 0.12, a: 0.07, d: 0.14 }), noise(o, { f: 3800, f2: 1500, q: 0.7, at: 0.14, g: 0.08, d: 0.14 })),
  'school-bell': (o) => [0, 0.42].forEach((at) => [hz('F#5'), hz('A5')].forEach((f) => bell(o, f, at, 0.09, 1.1))),
  firework: (o) => (
    tone(o, { f: 500, f2: 1500, g: 0.03, a: 0.05, d: 0.22 }),
    thump(o, 85, 0.5, 0.24, 0.4),
    noise(o, { color: 'pink', f: 700, f2: 250, q: 0.5, at: 0.24, g: 0.45, d: 0.5, send: 0.5 }),
    Array.from({ length: 9 }, () => noise(o, { f: between(2500, 5200), q: 4, at: between(0.4, 1.1), g: 0.09, d: 0.03, pan: between(-0.7, 0.7) }))
  ),
  finale: (o) => ['D4', 'A4', 'D5', 'F#5', 'A5', 'D6'].forEach((n, i) => bell(o, hz(n), i * 0.09, 0.1, 1.8)),
  // ---------- scene changes ----------
  stretch: (o) => (
    tone(o, { f: 110, f2: 420, a: 0.25, hold: 0.7, d: 0.4, g: 0.1, type: 'sawtooth', lp: 750, vibrato: { rate: 11, cents: 70 } }),
    [0.2, 0.55, 0.85, 1.1].forEach((at, i) => noise(o, { f: 500 + i * 160, f2: 900 + i * 200, q: 9, at, g: 0.2, a: 0.04, d: 0.12 }))
  ),
  snap: (o) => (tone(o, { f: 520, f2: 130, slide: 0.12, g: 0.25, d: 0.4, type: 'triangle', vibrato: { rate: 24, cents: 180 } }), noise(o, { f: 1800, q: 0.8, g: 0.22, d: 0.05 })),
  fall: (o) => tone(o, { f: 1174, f2: 330, a: 0.05, hold: 0.1, d: 0.6, g: 0.08, vibrato: { rate: 7, cents: 25 } }),
  thud: (o) => (thump(o, 95, 0.6, 0, 0.25), noise(o, { color: 'pink', f: 420, q: 0.5, g: 0.5, d: 0.18 })),
  slide: (o) => noise(o, { f: 700, f2: 2400, q: 1, g: 0.18, a: 0.12, d: 0.25 }),
  swipe: (o) => (noise(o, { f: 3400, f2: 900, q: 2.2, g: 0.28, a: 0.03, d: 0.2 }), noise(o, { f: 900, q: 6, at: 0.17, g: 0.25, d: 0.03 })),
  approved: (o) => (tone(o, { f: hz('D6'), g: 0.07, hold: 0.08, d: 0.03, type: 'square', lp: 2600 }), tone(o, { f: hz('A6'), at: 0.14, g: 0.06, hold: 0.16, d: 0.05, type: 'square', lp: 3000 })),
  eject: (o) => (tone(o, { f: 220, f2: 880, slide: 0.16, g: 0.16, d: 0.22, type: 'triangle' }), thump(o, 240, 0.2, 0, 0.07)),
  print: (o) => Array.from({ length: 12 }, (_, i) => noise(o, { f: i % 3 === 2 ? 1500 : 2100, q: 4, at: i * 0.055, g: 0.12, d: 0.035 })),
  gust: (o) => noise(o, { color: 'pink', f: 300, f2: 1100, q: 0.7, g: 0.55, a: 0.35, d: 0.7 }),
  transform: (o) => ['D5', 'E5', 'F#5', 'A5', 'B5', 'D6'].forEach((n, i) => bell(o, hz(n), i * 0.045, 0.06, 0.5)),
  drape: (o) => (noise(o, { color: 'pink', f: 1100, f2: 260, q: 0.6, g: 0.5, a: 0.08, d: 0.45 }), thump(o, 80, 0.25, 0.12, 0.2)),
  rustle: (o) => [0, 0.14, 0.24, 0.41].forEach((at) => noise(o, { color: 'pink', f: between(900, 1900), q: 0.8, at, g: 0.2, a: 0.02, d: 0.09 })),
  alarm: (o) => [0, 0.17].forEach((at) => tone(o, { f: hz('F#5'), f2: hz('D5'), at, g: 0.07, hold: 0.06, d: 0.08, type: 'square', lp: 2000 })),
  plunge: (o) => tone(o, { f: hz('D5'), f2: hz('D2'), a: 0.03, hold: 0.05, d: 0.62, g: 0.17, type: 'triangle', lp: 1500 }),
  box: (o) => (thump(o, 150, 0.45, 0, 0.12), noise(o, { f: 600, q: 0.8, g: 0.3, d: 0.08 })),
  tape: (o) => noise(o, { f: 1900, f2: 3400, q: 2.5, g: 0.2, a: 0.01, hold: 0.08, d: 0.05 }),
  stamp: (o) => (thump(o, 120, 0.6, 0, 0.1), noise(o, { f: 900, q: 0.8, g: 0.25, d: 0.04 })),
  burst: (o) => (noise(o, { f: 1300, q: 0.5, g: 0.4, d: 0.13 }), thump(o, 140, 0.4, 0, 0.12), [hz('D5'), hz('F#5'), hz('A5')].forEach((f, i) => bar(o, f, 0.05 + i * 0.05, 0.14))),
  winch: (o) => Array.from({ length: 9 }, (_, i) => (noise(o, { f: 1400, q: 7, at: i * 0.075, g: 0.14, d: 0.025, send: 0.3 }), tone(o, { f: 98, at: i * 0.075, g: 0.08, d: 0.06, type: 'sawtooth', lp: 400 }))),
  hook: (o) => (bell(o, 1320, 0, 0.09, 0.5), noise(o, { f: 2500, q: 2, g: 0.18, d: 0.04, send: 0.4 })),
  hatch: (o) => (thump(o, 75, 0.6, 0, 0.3), noise(o, { f: 380, q: 1.2, g: 0.35, d: 0.22, send: 0.6 }), tone(o, { f: 233, f2: 180, g: 0.06, a: 0.03, d: 0.35, type: 'sawtooth', lp: 900, send: 0.5 })),
  'power-up': (o) => (tone(o, { f: 55, f2: 220, g: 0.13, a: 0.3, d: 0.6, type: 'sawtooth', lp: 500, send: 0.3 }), [hz('B4'), hz('D5'), hz('F#5')].forEach((f, i) => tone(o, { f, at: 0.35 + i * 0.09, g: 0.05, d: 0.18, type: 'square', lp: 1800, send: 0.4 }))),
  dive: (o) => (tone(o, { f: 180, f2: 1500, g: 0.12, a: 0.05, d: 0.45, type: 'square', lp: 2200, vibrato: { rate: 32, cents: 90 }, send: 0.2 }), noise(o, { f: 900, f2: 5000, q: 1.5, g: 0.14, a: 0.1, d: 0.35 })),
  printer: (o) => [0, 0.13, 0.26, 0.39].forEach((at, i) => (noise(o, { f: i % 2 ? 1500 : 1150, q: 3, at, g: 0.17, a: 0.01, hold: 0.05, d: 0.04 }), tone(o, { f: i % 2 ? 233 : 196, at, g: 0.05, hold: 0.05, d: 0.04, type: 'sawtooth', lp: 900 }))),
  fold: (o) => [0, 0.09, 0.19].forEach((at, i) => noise(o, { f: 2300 + i * 700, q: 1, at, g: 0.2, a: 0.012, d: 0.07 })),
  launch: (o) => (noise(o, { color: 'pink', f: 350, f2: 1900, q: 0.8, g: 0.5, a: 0.2, d: 0.6 }), ['D4', 'A4', 'D5', 'E5', 'A5'].forEach((n, i) => bar(o, hz(n), i * 0.06, 0.12))),
})

export type SoundId = keyof typeof catalogue
export const soundIds = Object.keys(catalogue) as SoundId[]

/**
 * Loudness corrections, from measuring every sound on its own. Start here if one sound sticks
 * out or gets lost: 1.4 is a little louder, 0.7 a little quieter.
 */
const TRIM: Partial<Record<SoundId, number>> = {
  firework: 0.65,
  hatch: 0.75,
  thud: 0.8,
  start: 0.8,
  'teleport-in': 0.75,
  swipe: 2.2,
  fold: 1.8,
  page: 1.6,
  tape: 1.6,
  printer: 1.7,
  winch: 2.6,
  rustle: 2.2,
  year: 2.6,
  print: 4,
  chalk: 4,
  coins: 1.6,
  click: 2,
  send: 2,
  receipt: 2,
  light: 1.5,
  screen: 1.3,
}

export const sounds = Object.fromEntries(
  soundIds.map((id) => [id, (o: Out) => catalogue[id]({ ...o, gain: o.gain * (TRIM[id] ?? 1) })]),
) as Record<SoundId, Sound>

/** Sounds the game repeats on its own: each play gets quieter until it stays silent, until he moves on. */
export const TIRES: Partial<Record<SoundId, number>> = { firework: 5 }

export const isSound = (name: string): name is SoundId => Object.prototype.hasOwnProperty.call(catalogue, name)

/** His reactions to being clicked, by the names in character/pose.ts. Fidgets stay silent. */
export const REACTIONS: Record<string, SoundId> = {
  hop: 'jump',
  wave: 'boop',
  giggle: 'giggle',
  spin: 'spin',
  thumbsUp: 'cheer',
  highfive: 'highfive',
  annoyed: 'annoyed',
}
