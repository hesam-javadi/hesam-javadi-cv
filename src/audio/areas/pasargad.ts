// PEP (Pasargad Electronic Payment): a Tehran street just after sunrise. One card terminal
// travels from the wall, through three checks and Shaparak, to its first payment in a shop.
// Each cue's `x` is the trigger from the area's design, so a prop that moves there moves here.
import { noise, tone } from '../synth'
import type { AreaSound } from './types'

export const pasargad: AreaSound = {
  // Pavement, except the giant keypad under the three checks.
  surface: (x, y) => (y > 0.7 && x < 12 ? 'plastic' : 'stone'),
  echo: 0.2,
  ambience: (bed) => {
    // The city waking up: far traffic, soft air.
    bed.air({ color: 'brown', f: 210, g: 0.2, sway: { every: 13, depth: 0.5 } })
    bed.air({ f: 700, g: 0.1, sway: { every: 8, depth: 0.5 } })
    // Sparrows in the two trees.
    bed.sometimes(1.8, 5, (o) => {
      const pan = Math.random() * 1.6 - 0.8
      const f = 3100 + Math.random() * 900
      const n = 2 + Math.floor(Math.random() * 4)
      for (let i = 0; i < n; i++) tone(o, { f: f * (1 + (i % 2) * 0.12), f2: f * 0.86, slide: 0.05, at: i * 0.1, g: 0.026, a: 0.008, d: 0.06, pan, send: 0.3 })
    })
    // A bicycle bell, or a car a street away.
    bed.sometimes(11, 20, (o) => {
      if (Math.random() < 0.5) [0, 0.12].forEach((at) => tone(o, { f: 2349, at, g: 0.016, d: 0.35, pan: -0.7, send: 0.6 }))
      else noise(o, { color: 'pink', f: 260, f2: 420, q: 0.7, g: 0.13, a: 1.1, d: 1.4, pan: 0.6 })
    })
  },
  music: {
    gain: 0.9,
    chords: ['B2 F#3 B3 D4', 'G2 D3 B3 D4', 'D3 A3 D4 F#4', 'A2 E3 A3 C#4'],
    pad: 0.12,
    arp: { play: 'pluck', pattern: '1.34.3412.34.342', gain: 0.13, octave: 1 },
    bass: { pattern: '1..1..1.1..1..2.', gain: 0.28 },
    lead: { play: 'keys', gain: 0.2 },
    beat: { pattern: 'k.h.k.h.k.h.k.hh', gain: 0.3 },
  },
  cues: [
    // 1. The wall: each column of terminals wakes as he passes, up the scale.
    { x: 0.28, play: 'screen' },
    { x: 0.85, play: 'screen', pitch: 1.122 },
    { x: 1.42, play: 'screen', pitch: 1.26 },
    { x: 1.99, play: 'screen', pitch: 1.498 },
    { x: 2.56, play: 'screen', pitch: 1.682 },
    { x: 3.13, play: 'screen', pitch: 2 },
    { x: 3.4, play: 'lift-off' },
    // 2. Three checks: the halves lock, each a step higher.
    { x: 7.0, play: 'lock' },
    { x: 8.5, play: 'lock', pitch: 1.122 },
    { x: 10.0, play: 'lock', pitch: 1.26 },
    // 3. Shaparak: sent, bounced back, switched, sent again, approved.
    { x: 12.2, play: 'send' },
    { x: 12.9, play: 'bounce' },
    { x: 13.25, play: 'switch' },
    { x: 13.6, play: 'send', pitch: 1.122 },
    { x: 14.3, play: 'registered' },
    // 4. The shop opens and takes its first payment.
    { x: 18.4, play: 'shutter' },
    { x: 21.7, play: 'set-down' },
    { x: 22.05, play: 'card-tap' },
    { x: 22.24, play: 'light' },
    { x: 22.41, play: 'light', pitch: 1.122 },
    { x: 22.59, play: 'light', pitch: 1.26 },
    { x: 22.76, play: 'light', pitch: 1.498 },
    { x: 22.9, play: 'paid' },
    { x: 22.95, play: 'receipt' },
  ],
  actions: { 'pasargad-shop': 'shop-change', 'pasargad-pay': 'pay' },
}
