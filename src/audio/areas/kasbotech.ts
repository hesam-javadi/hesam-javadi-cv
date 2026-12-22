// Kasbotech: a bright trading floor. Low room tone, tickers and message capsules; the
// candles answer him, rising on a step up and falling on a step down.
import { noise, tone } from '../synth'
import { sounds } from '../sounds'
import type { AreaSound } from './types'

export const kasbotech: AreaSound = {
  surface: () => 'glass',
  echo: 0.3,
  ambience: (bed) => {
    bed.air({ f: 360, filter: 'bandpass', q: 0.8, g: 0.22, sway: { every: 3.1, depth: 0.35 } })
    bed.air({ f: 1100, filter: 'bandpass', q: 0.7, g: 0.06, sway: { every: 1.7, depth: 0.5 } })
    // The ticker band.
    bed.sometimes(0.5, 1.6, (o) => noise(o, { f: 3600, q: 5, g: 0.05, d: 0.02, pan: Math.random() - 0.5 }))
    bed.sometimes(3, 6, (o) => sounds.capsule({ ...o, gain: 0.35 }))
    bed.sometimes(6, 12, (o) => [0, 0.16].forEach((at) => tone(o, { f: 1174, at, g: 0.018, hold: 0.07, d: 0.04, pan: -0.6, send: 0.4 })))
  },
  music: {
    gain: 0.8,
    chords: ['D3 A3 D4 F#4', 'G2 D3 B3 D4', 'B2 F#3 B3 D4', 'A2 E3 A3 C#4'],
    arp: { play: 'pluck', pattern: '3.4.3.4.3.4.34.4', gain: 0.15, octave: 1 },
    bass: { pattern: '1.2.3.2.1.2.3.2.', gain: 0.32 },
    lead: { play: 'pluck', gain: 0.24 },
    beat: { pattern: 'k.hhk.h.k.hhk.h.', gain: 0.34 },
  },
  cues: [
    { x: 4.45, play: 'trade-up' },
    { x: 7.85, play: 'trade-down' },
    { x: 9.0, play: 'coins' },
    { x: 11.45, play: 'trade-up', pitch: 1.122 },
    { x: 15.05, play: 'trade-down' },
    { x: 18.85, play: 'trade-up', pitch: 1.335 },
    { x: 23.05, play: 'trade-down' },
    { x: 25.0, play: 'sparkle' },
  ],
}
