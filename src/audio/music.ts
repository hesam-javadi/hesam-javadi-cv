// The music: one theme, re-orchestrated for every area. All areas share a tempo, a bar count
// and the notes of D major, so the arrangement can change at any bar line and always fits.
// A loop is eight bars (four chords, two bars each), split into eighth notes: 64 steps.

import type { AreaSound } from './areas/types'
import { outOn, type Mixer } from './mixer'
import { fm, hz, noise, tone, type Out } from './synth'

export const BPM = 126
const STEP = 60 / BPM / 2
const LOOP = 64
/** Notes are placed this far ahead, so a slow frame never makes the music stumble. */
const LOOKAHEAD = 0.35

export type Instrument = 'keys' | 'marimba' | 'musicbox' | 'pluck' | 'flute' | 'chip' | 'bell'

/** Four chords, each spelled low to high. */
export type Chords = [string, string, string, string]

export interface Arrangement {
  chords: Chords
  /** Overall level of the area's music. */
  gain?: number
  /** A held chord underneath. 0 leaves it out. */
  pad?: number
  /** One bar of eighths per chord note: digits pick chord notes from the bottom, dots rest. 16 steps, repeating. */
  arp?: { play: Instrument; pattern: string; gain: number; octave?: number }
  /** Same, for the bass; it only uses the chord's lowest notes, an octave down. */
  bass?: { pattern: string; gain: number }
  /** The theme, or a part of it. */
  lead?: { play: Instrument; gain: number; octave?: number }
  /** 16 steps: `k` soft kick, `h` hat, `w` woodblock. */
  beat?: { pattern: string; gain: number }
}

/** The theme: a call (first pass) and its answer (second pass). The third pass rests, for reading. */
const THEME = [
  `A4 . . B4 . A4 . F#4  E4 . . F#4 . . . .   D5 . . C#5 . B4 . A4  B4 . . . . . . .
   B4 . . A4 . G4 . F#4  D4 . . E4 . . . .    E4 . . F#4 . A4 . B4  A4 . . . . . . .`,
  `F#5 . . E5 . D5 . .   A4 . . . . . . .     D5 . . E5 . F#5 . .   D5 . . . . . . .
   G5 . F#5 . E5 . D5 .  B4 . . . . . . .     C#5 . . D5 . E5 . .   A4 . . . . . . .`,
].map((s) => s.trim().split(/\s+/).map((n) => (n === '.' ? 0 : hz(n))))

const PLAY: Record<Instrument, (o: Out, f: number, g: number) => void> = {
  keys: (o, f, g) => fm(o, { f, ratio: 1, index: 0.9, g, a: 0.006, d: 1.1, send: 0.25 }),
  marimba: (o, f, g) => {
    tone(o, { f, g, d: 0.4, send: 0.2 })
    tone(o, { f: f * 3.93, g: g * 0.2, d: 0.08 })
  },
  musicbox: (o, f, g) => fm(o, { f, ratio: 5.02, index: 0.35, g, d: 1, send: 0.35 }),
  pluck: (o, f, g) => tone(o, { f, g, d: 0.26, type: 'triangle', lp: Math.min(f * 4, 3200), send: 0.2 }),
  flute: (o, f, g) => {
    tone(o, { f, g, a: 0.07, hold: 0.22, d: 0.45, vibrato: { rate: 5, cents: 14 }, send: 0.45 })
    noise(o, { f: f * 2, q: 6, g: g * 0.12, a: 0.03, d: 0.2 })
  },
  chip: (o, f, g) => tone(o, { f, g: g * 0.55, hold: 0.07, d: 0.18, type: 'square', lp: 1700, send: 0.3 }),
  bell: (o, f, g) => fm(o, { f, ratio: 3.5, index: 0.7, g, d: 1.6, send: 0.45 }),
}

const DRUMS: Record<string, (o: Out, g: number) => void> = {
  k: (o, g) => tone(o, { f: 105, f2: 48, g, d: 0.13 }),
  h: (o, g) => noise(o, { f: 7000, filter: 'highpass', g: g * 0.22, d: 0.03 }),
  w: (o, g) => tone(o, { f: 880, f2: 820, g: g * 0.25, d: 0.05, type: 'triangle' }),
}

/** A held chord: two slightly detuned voices per note, opening and closing over its two bars. */
function pad(o: Out, notes: number[], g: number) {
  const length = STEP * 16
  for (const f of notes) {
    for (const cents of [-5, 5]) {
      tone(o, { f: f * Math.pow(2, cents / 1200), type: 'triangle', lp: 900, a: length * 0.35, hold: length * 0.3, d: length * 0.6, g: g / notes.length, send: 0.3 })
    }
  }
}

export class Music {
  private step = 0
  private next = 0
  private area: AreaSound | null = null
  private chords: number[][] = []
  /** 0 standing still .. 1 walking: the tune and the beat step back while the visitor reads. */
  private energy = 0
  private mixer: Mixer

  constructor(mixer: Mixer) {
    this.mixer = mixer
  }

  update(area: AreaSound, moving: boolean, dt: number) {
    const now = this.mixer.ctx.currentTime
    this.energy += ((moving ? 1 : 0) - this.energy) * (1 - Math.exp(-dt / (moving ? 0.6 : 4)))
    // First note, or back from a pause: carry on from now rather than rushing to catch up.
    if (this.next < now - 0.05) this.next = now + 0.05
    while (this.next < now + LOOKAHEAD) {
      // A new area takes over at the next bar line.
      if (area !== this.area && (this.step % 8 === 0 || !this.area)) {
        this.area = area
        this.chords = area.music.chords.map((c) => c.split(' ').map(hz))
      }
      this.play(this.next)
      this.next += STEP
      this.step = (this.step + 1) % (LOOP * 3)
    }
  }

  private play(t: number) {
    const m = this.area?.music
    if (!m) return
    const i = this.step % LOOP
    const chord = this.chords[Math.floor(i / 16)]
    const bar = i % 16
    const o = outOn(this.mixer, 'music', t, m.gain ?? 1)
    // Eighths off the beat are a little softer, so patterns breathe.
    const accent = bar % 8 === 0 ? 1 : bar % 2 ? 0.72 : 0.86
    const awake = 0.25 + this.energy * 0.75

    if (m.pad && bar === 0) pad(o, chord, m.pad)
    if (m.arp) {
      const n = Number(m.arp.pattern[bar % m.arp.pattern.length])
      if (n) {
        const f = chord[(n - 1) % chord.length] * (n > chord.length ? 2 : 1) * Math.pow(2, m.arp.octave ?? 0)
        PLAY[m.arp.play](o, f, m.arp.gain * accent * (0.55 + this.energy * 0.45))
      }
    }
    if (m.bass) {
      const n = Number(m.bass.pattern[bar % m.bass.pattern.length])
      if (n) tone(o, { f: chord[n - 1] / 2, type: 'triangle', lp: 420, g: m.bass.gain * accent * (0.5 + this.energy * 0.5), a: 0.01, hold: 0.06, d: 0.3 })
    }
    if (m.lead) {
      const f = THEME[Math.floor(this.step / LOOP)]?.[i]
      if (f) PLAY[m.lead.play](o, f * Math.pow(2, m.lead.octave ?? 0), m.lead.gain * awake)
    }
    if (m.beat) DRUMS[m.beat.pattern[bar % m.beat.pattern.length]]?.(o, m.beat.gain * accent * this.energy)
  }
}
