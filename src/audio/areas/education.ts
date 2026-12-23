// Education: a quiet classroom inside a notebook. Room tone, chalk, turning pages and a
// school bell at the door; the theme plays on a music box.
import { sounds } from '../sounds'
import { noise } from '../synth'
import type { AreaSound } from './types'

export const education: AreaSound = {
  surface: (x, y) => (y > 0.4 ? (x < 8 ? 'book' : 'wood') : 'paper'),
  echo: 0.35,
  ambience: (bed) => {
    bed.air({ f: 600, g: 0.14 })
    // The classroom clock.
    bed.sometimes(1, 1, (o) => noise(o, { f: 2600, q: 8, g: 0.045, d: 0.02, pan: -0.4, send: 0.3 }))
    bed.sometimes(5, 10, (o) => sounds.chalk({ ...o, gain: 0.8 }))
    bed.sometimes(6, 13, (o) => sounds.page({ ...o, gain: 0.55 }))
  },
  music: {
    gain: 1.1,
    chords: ['D3 A3 D4 F#4', 'B2 F#3 B3 D4', 'G2 D3 B3 D4', 'A2 E3 A3 C#4'],
    pad: 0.1,
    arp: { play: 'pluck', pattern: '1...3.4.....3.4.', gain: 0.15 },
    lead: { play: 'musicbox', gain: 0.17, octave: 1 },
  },
  cues: [
    { x: 0.5, play: 'school-bell' },
    // Passing the middle of the chalkboard.
    { x: 11.2, play: 'chalk' },
  ],
}
