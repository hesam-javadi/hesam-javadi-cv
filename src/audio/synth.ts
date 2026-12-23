// Every sound in the game is synthesised from the few building blocks in this file: no audio
// files are downloaded. Each block schedules its nodes on the audio clock and lets them go
// when it ends, so a sound costs nothing once it has played.

export type NoiseColor = 'white' | 'pink' | 'brown'

/** Where a sound goes: the bus it plays into, the shared reverb, and when it starts. */
export interface Out {
  ctx: BaseAudioContext
  bus: AudioNode
  reverb: AudioNode
  noise: Record<NoiseColor, AudioBuffer>
  /** Start time on the audio clock. */
  t: number
  /** Loudness multiplier for the whole sound. */
  gain: number
  /** Pitch multiplier for the whole sound (1 = as written). */
  pitch: number
}

const SILENT = 0.0001

interface Envelope {
  /** Seconds after the sound starts. */
  at?: number
  /** Peak level. */
  g?: number
  /** Attack, hold and decay in seconds. */
  a?: number
  hold?: number
  d?: number
  /** 0..1 sent to the shared reverb. */
  send?: number
  /** -1 left .. 1 right. */
  pan?: number
}

export interface Tone extends Envelope {
  type?: OscillatorType
  /** Frequency in Hz; slides to `f2` over the sound (or over `slide` seconds). */
  f: number
  f2?: number
  slide?: number
  /** Low-pass cutoff in Hz, for softer edges. */
  lp?: number
  vibrato?: { rate: number; cents: number }
}

export interface Noise extends Envelope {
  color?: NoiseColor
  filter?: BiquadFilterType
  f: number
  f2?: number
  q?: number
}

export interface Fm extends Envelope {
  f: number
  /** Modulator frequency as a multiple of `f`. */
  ratio: number
  /** Brightness at the strike; it fades faster than the note. */
  index: number
}

function envelope(o: Out, e: Envelope, defaults: { a: number; d: number }) {
  const { ctx } = o
  const start = o.t + (e.at ?? 0)
  const a = e.a ?? defaults.a
  const d = e.d ?? defaults.d
  const peak = Math.max(SILENT, (e.g ?? 0.3) * o.gain)
  const end = start + a + (e.hold ?? 0) + d
  const amp = ctx.createGain()
  amp.gain.setValueAtTime(0, start)
  amp.gain.linearRampToValueAtTime(peak, start + a)
  if (e.hold) amp.gain.setValueAtTime(peak, start + a + e.hold)
  amp.gain.exponentialRampToValueAtTime(SILENT, end)
  let tail: AudioNode = amp
  if (e.pan) {
    const p = ctx.createStereoPanner()
    p.pan.value = e.pan
    tail = amp.connect(p)
  }
  tail.connect(o.bus)
  if (e.send) {
    const s = ctx.createGain()
    s.gain.value = e.send
    tail.connect(s).connect(o.reverb)
  }
  return { amp, start, end: end + 0.02 }
}

/** One oscillator with an envelope: beeps, plucks, slides. */
export function tone(o: Out, v: Tone) {
  const { ctx } = o
  const { amp, start, end } = envelope(o, v, { a: 0.004, d: 0.2 })
  const osc = ctx.createOscillator()
  osc.type = v.type ?? 'sine'
  osc.frequency.setValueAtTime(v.f * o.pitch, start)
  if (v.f2) osc.frequency.exponentialRampToValueAtTime(v.f2 * o.pitch, v.slide ? start + v.slide : end)
  if (v.vibrato) {
    const lfo = ctx.createOscillator()
    const depth = ctx.createGain()
    lfo.frequency.value = v.vibrato.rate
    depth.gain.value = v.vibrato.cents
    lfo.connect(depth).connect(osc.detune)
    lfo.start(start)
    lfo.stop(end)
  }
  if (v.lp) {
    const f = ctx.createBiquadFilter()
    f.type = 'lowpass'
    f.frequency.value = v.lp
    osc.connect(f).connect(amp)
  } else osc.connect(amp)
  osc.start(start)
  osc.stop(end)
}

/** Filtered noise with an envelope: steps, air, paper, impacts. */
export function noise(o: Out, v: Noise) {
  const { ctx } = o
  const { amp, start, end } = envelope(o, v, { a: 0.003, d: 0.1 })
  const src = ctx.createBufferSource()
  src.buffer = o.noise[v.color ?? 'white']
  src.loop = true
  const f = ctx.createBiquadFilter()
  f.type = v.filter ?? 'bandpass'
  f.Q.value = v.q ?? 1
  f.frequency.setValueAtTime(v.f * o.pitch, start)
  if (v.f2) f.frequency.exponentialRampToValueAtTime(v.f2 * o.pitch, end)
  src.connect(f).connect(amp)
  // A random offset, so repeated sounds never use the same stretch of noise.
  src.start(start, Math.random() * (src.buffer.duration - 0.1))
  src.stop(end)
}

/** Two-operator FM: bells, electric piano, glass. */
export function fm(o: Out, v: Fm) {
  const { ctx } = o
  const { amp, start, end } = envelope(o, v, { a: 0.003, d: 0.6 })
  const f = v.f * o.pitch
  const carrier = ctx.createOscillator()
  const mod = ctx.createOscillator()
  const depth = ctx.createGain()
  carrier.frequency.value = f
  mod.frequency.value = f * v.ratio
  depth.gain.setValueAtTime(f * v.index, start)
  depth.gain.exponentialRampToValueAtTime(Math.max(0.01, f * v.index * 0.02), start + (v.d ?? 0.6) * 0.6)
  mod.connect(depth).connect(carrier.frequency)
  carrier.connect(amp)
  carrier.start(start)
  mod.start(start)
  carrier.stop(end)
  mod.stop(end)
}

// ---------- notes ----------

const SEMITONES: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }

/** 'F#4' to Hz (A4 = 440). */
export function hz(note: string) {
  const m = /^([A-G])(#?)(\d)$/.exec(note)
  if (!m) throw new Error(`Not a note: ${note}`)
  return 440 * Math.pow(2, (SEMITONES[m[1]] + (m[2] ? 1 : 0) + (Number(m[3]) - 4) * 12 - 9) / 12)
}

// ---------- shared buffers ----------

/** A few seconds of looping noise in each colour. */
export function makeNoise(ctx: BaseAudioContext): Record<NoiseColor, AudioBuffer> {
  const seconds = 3
  const n = Math.floor(ctx.sampleRate * seconds)
  // The tail is blended into the head, so a loop never clicks.
  const blend = Math.floor(ctx.sampleRate * 0.1)
  const make = (next: () => number) => {
    const raw = Float32Array.from({ length: n + blend }, next)
    const buffer = ctx.createBuffer(1, n, ctx.sampleRate)
    const out = buffer.getChannelData(0)
    out.set(raw.subarray(0, n))
    for (let i = 0; i < blend; i++) {
      const k = i / blend
      out[i] = raw[i] * Math.sqrt(k) + raw[n + i] * Math.sqrt(1 - k)
    }
    return buffer
  }
  const white = () => Math.random() * 2 - 1
  let b0 = 0
  let b1 = 0
  let b2 = 0
  let brown = 0
  return {
    white: make(white),
    pink: make(() => {
      const w = white()
      b0 = 0.99765 * b0 + w * 0.099046
      b1 = 0.963 * b1 + w * 0.2965164
      b2 = 0.57 * b2 + w * 1.0526913
      return (b0 + b1 + b2 + w * 0.1848) * 0.22
    }),
    brown: make(() => {
      brown = (brown + 0.02 * white()) / 1.02
      return brown * 3.5
    }),
  }
}

/** The room: a short, dark, decaying burst of stereo noise. */
export function makeRoom(ctx: BaseAudioContext, seconds = 1.8) {
  const n = Math.floor(ctx.sampleRate * seconds)
  const buffer = ctx.createBuffer(2, n, ctx.sampleRate)
  for (let c = 0; c < 2; c++) {
    const data = buffer.getChannelData(c)
    let low = 0
    for (let i = 0; i < n; i++) {
      const k = i / n
      low += (Math.random() * 2 - 1 - low) * (0.55 - k * 0.42)
      data[i] = low * Math.pow(1 - k, 3)
    }
  }
  return buffer
}
