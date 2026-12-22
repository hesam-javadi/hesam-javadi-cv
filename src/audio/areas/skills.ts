// Skills: the engine room, the one dark area. A deep hum, blinking lights, a slow gear and a
// long echo. Each "?" block he hops under plays a note higher than the last.
import { SKILL_BLOCKS } from '../../world/conductor/timeline'
import { sounds } from '../sounds'
import { hz, noise, tone } from '../synth'
import type { AreaSound } from './types'

/** D, E, F#, A, B: the five blocks climb the scale. */
const CLIMB = [1, 1.122, 1.26, 1.498, 1.682]

export const skills: AreaSound = {
  surface: () => 'metal',
  echo: 0.7,
  ambience: (bed) => {
    bed.hum({ f: 61.7, g: 0.055 })
    bed.hum({ f: 123.5, g: 0.028, type: 'sawtooth', lp: 260 })
    bed.air({ color: 'brown', f: 320, g: 0.22, sway: { every: 11, depth: 0.3 } })
    bed.sometimes(0.7, 2.4, (o) => tone(o, { f: hz(['B5', 'D6', 'F#6', 'B6'][Math.floor(Math.random() * 4)]), g: 0.016, hold: 0.03, d: 0.04, pan: Math.random() * 1.6 - 0.8, send: 0.8 }))
    // The gear's teeth.
    bed.sometimes(1.05, 1.05, (o) => noise(o, { f: 700, q: 6, g: 0.07, d: 0.04, send: 0.6 }))
    // The rabbit carrying messages between the racks.
    bed.sometimes(4, 8, (o) => sounds.hop({ ...o, gain: 0.8 }))
  },
  music: {
    gain: 0.75,
    chords: ['B2 F#3 B3 D4', 'B2 F#3 A3 D4', 'E3 B3 D4 G4', 'F#2 C#3 A3 C#4'],
    pad: 0.24,
    arp: { play: 'chip', pattern: '1.4.3.4.1.4.3.2.', gain: 0.1, octave: 1 },
    bass: { pattern: '1.....1...1.....', gain: 0.4 },
    lead: { play: 'bell', gain: 0.1 },
    beat: { pattern: 'k.....h.k.....h.', gain: 0.36 },
  },
  cues: SKILL_BLOCKS.map((x, i) => ({ x: x - 0.05, play: 'block' as const, pitch: CLIMB[i] })),
}
