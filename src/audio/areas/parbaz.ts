// Parbaz: a launch ridge in the open air. Wind, distant birds, and the variometer that
// paraglider pilots really fly with: it beeps while the air is lifting them.
import { sounds } from '../sounds'
import { tone } from '../synth'
import type { AreaSound } from './types'

export const parbaz: AreaSound = {
  surface: (x) => (x > 7.5 && x < 16 ? 'cloud' : 'grass'),
  echo: 0.12,
  ambience: (bed) => {
    bed.air({ f: 480, g: 0.23, sway: { every: 7, depth: 0.7 } })
    bed.air({ f: 1300, filter: 'bandpass', q: 1.2, g: 0.05, sway: { every: 5, depth: 0.9 } })
    const rush = bed.air({ f: 750, filter: 'bandpass', q: 0.6, g: 0 })
    let flying = false
    let nextBeep = 0
    bed.onMoment((m, now, out) => {
      if (m.flying !== flying) {
        flying = m.flying
        rush.gain.setTargetAtTime(flying ? 0.24 : 0, now, flying ? 0.35 : 0.2)
      }
      if (m.climbing && now > nextBeep) {
        nextBeep = now + 0.3
        sounds.vario(out())
      }
    })
    bed.sometimes(3, 8, (o) => {
      const pan = Math.random() * 1.6 - 0.8
      const f = 2600 + Math.random() * 900
      for (let i = 0; i < 3; i++) tone(o, { f, f2: f * 1.25, slide: 0.05, at: i * 0.13, g: 0.03, a: 0.015, d: 0.08, pan, send: 0.3 })
    })
  },
  music: {
    gain: 0.62,
    chords: ['G2 D3 B3 D4', 'D3 A3 D4 F#4', 'E3 B3 D4 G4', 'A2 E3 A3 C#4'],
    pad: 0.28,
    arp: { play: 'keys', pattern: '1.2.3.4.5.4.3.2.', gain: 0.09 },
    lead: { play: 'flute', gain: 0.17, octave: 1 },
  },
  cues: [
    { x: 0.3, play: 'tick' },
    { x: 2.4, play: 'tick', pitch: 1.122 },
    { x: 4.5, play: 'tick', pitch: 1.335 },
    { x: 20.6, play: 'target' },
  ],
}
