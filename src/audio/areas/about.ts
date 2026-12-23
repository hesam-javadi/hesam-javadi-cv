// About: a calm, friendly start. Light air, a warm electric piano and the theme on marimba.
import { fm, hz } from '../synth'
import type { AreaSound } from './types'

const chimes = ['A5', 'B5', 'D6', 'E6', 'F#6'].map(hz)

export const about: AreaSound = {
  surface: (_x, y) => (y > 0.5 ? 'stone' : 'soft'),
  echo: 0.25,
  ambience: (bed) => {
    bed.air({ f: 500, g: 0.16, sway: { every: 8, depth: 0.6 } })
    // The floating denim cubes turning in the air.
    bed.sometimes(4, 9, (o) => fm(o, { f: chimes[Math.floor(Math.random() * chimes.length)], ratio: 3.5, index: 0.5, g: 0.035, d: 1.6, send: 0.6, pan: Math.random() * 1.2 - 0.6 }))
  },
  music: {
    gain: 0.82,
    chords: ['D3 A3 D4 F#4', 'B2 F#3 B3 D4', 'G2 D3 B3 D4', 'A2 E3 A3 C#4'],
    pad: 0.18,
    arp: { play: 'keys', pattern: '1.3.4.3.2.3.4.3.', gain: 0.11 },
    bass: { pattern: '1.....1.1.......', gain: 0.26 },
    lead: { play: 'marimba', gain: 0.24 },
    beat: { pattern: 'k.h...h.k.h...h.', gain: 0.22 },
  },
  cues: [{ x: 7.6, play: 'sparkle', gain: 0.6 }],
}
