// Rahkar: a cheerful warehouse. Conveyor rumble and rollers, the odd parcel put down far
// away, and a scanner beep at each marketplace door. Marimba and woodblock keep it playful.
import { noise, tone } from '../synth'
import type { AreaSound } from './types'

export const rahkar: AreaSound = {
  surface: (x, y) => (y > 0.5 ? 'belt' : x > 11.2 && x < 15.2 ? 'paper' : 'concrete'),
  echo: 0.45,
  ambience: (bed) => {
    bed.air({ color: 'brown', f: 170, g: 0.3 })
    bed.hum({ f: 73.4, g: 0.05, type: 'triangle' })
    // Rollers, regular as the belt.
    bed.sometimes(0.42, 0.42, (o) => noise(o, { f: 850, q: 5, g: 0.05, d: 0.04, pan: 0.3 }))
    bed.sometimes(4, 9, (o) => {
      const pan = Math.random() * 1.4 - 0.7
      tone(o, { f: 140, f2: 65, g: 0.12, d: 0.12, pan, send: 0.8 })
      noise(o, { f: 600, g: 0.07, d: 0.07, pan, send: 0.8 })
    })
    // A forklift reversing, two halls away.
    bed.sometimes(12, 22, (o) => [0, 0.5, 1].forEach((at) => tone(o, { f: 1174, at, g: 0.014, hold: 0.2, d: 0.05, pan: -0.7, send: 0.9 })))
  },
  music: {
    chords: ['D3 A3 D4 F#4', 'D3 A3 D4 F#4', 'G2 D3 B3 D4', 'A2 E3 A3 C#4'],
    arp: { play: 'marimba', pattern: '..3...4...3..34.', gain: 0.16 },
    bass: { pattern: '1...2...1...2.1.', gain: 0.34 },
    lead: { play: 'marimba', gain: 0.24, octave: 1 },
    beat: { pattern: 'k.w.k.ww..w.k.w.', gain: 0.34 },
  },
  cues: [
    { x: 3.6, play: 'scan' },
    { x: 12.2, play: 'scan' },
    { x: 20.8, play: 'scan' },
  ],
}
