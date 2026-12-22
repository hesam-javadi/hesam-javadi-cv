// Contact: the rooftop at golden hour. A warm breeze, crickets, the city far below, and the
// theme coming home on bells and electric piano.
import { tone } from '../synth'
import type { AreaSound } from './types'

export const contact: AreaSound = {
  surface: () => 'roof',
  echo: 0.3,
  ambience: (bed) => {
    bed.air({ f: 420, g: 0.15, sway: { every: 9, depth: 0.6 } })
    bed.air({ color: 'brown', f: 130, g: 0.18 })
    bed.sometimes(1.6, 3.4, (o) => {
      const pan = Math.random() < 0.5 ? -0.6 : 0.6
      for (let i = 0; i < 4; i++) tone(o, { f: 4300, at: i * 0.055, g: 0.012, a: 0.008, d: 0.03, pan })
    })
  },
  music: {
    gain: 0.78,
    chords: ['G2 D3 B3 D4', 'A2 E3 A3 C#4', 'B2 F#3 B3 D4', 'D3 A3 D4 F#4'],
    pad: 0.26,
    arp: { play: 'keys', pattern: '1.3.4.5.4.3.4.3.', gain: 0.12 },
    bass: { pattern: '1.......1.......', gain: 0.24 },
    lead: { play: 'bell', gain: 0.13 },
    beat: { pattern: 'k.h...h.k.h...h.', gain: 0.16 },
  },
  cues: [{ x: 9.2, play: 'finale' }],
}
