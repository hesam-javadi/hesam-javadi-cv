// Ambience: the continuous sound of a place. An area describes its bed with the helpers here;
// beds fade in and out as he moves between areas and are torn down once silent.

import type { Mixer } from './mixer'
import type { NoiseColor, Out } from './synth'

/** What an area can react to, every frame. */
export interface Moment {
  /** Position inside the area, in the area's own units (the same as its path in timeline.ts). */
  x: number
  /** Under the wing: climbing in a thermal or gliding. */
  flying: boolean
  climbing: boolean
}

export interface BedTools {
  /** A steady layer of filtered noise; `sway` moves its level slowly, like wind. */
  air(o: { color?: NoiseColor; filter?: BiquadFilterType; f: number; q?: number; g: number; sway?: { every: number; depth: number } }): GainNode
  /** A steady tone, for machines and mains hum. */
  hum(o: { f: number; g: number; type?: OscillatorType; lp?: number }): GainNode
  /** Something that happens now and then, at a random moment between `min` and `max` seconds apart. */
  sometimes(min: number, max: number, play: (o: Out) => unknown): void
  /** Called every frame while the area is audible. */
  onMoment(fn: (m: Moment, now: number, o: (gain?: number) => Out) => void): void
}

export class Bed {
  private gain: GainNode
  private sources: AudioScheduledSourceNode[] = []
  private events: { next: number; min: number; max: number; play: (o: Out) => unknown }[] = []
  private watchers: Parameters<BedTools['onMoment']>[0][] = []
  private level = 0
  private mixer: Mixer

  constructor(mixer: Mixer, build: (tools: BedTools) => void) {
    this.mixer = mixer
    const { ctx } = mixer
    this.gain = ctx.createGain()
    this.gain.gain.value = 0
    this.gain.connect(mixer.buses.ambience)
    const start = (s: AudioScheduledSourceNode) => {
      s.start()
      this.sources.push(s)
    }
    build({
      air: ({ color = 'pink', filter = 'lowpass', f, q = 0.7, g, sway }) => {
        const src = ctx.createBufferSource()
        src.buffer = mixer.noise[color]
        src.loop = true
        const shape = ctx.createBiquadFilter()
        shape.type = filter
        shape.frequency.value = f
        shape.Q.value = q
        const amp = ctx.createGain()
        amp.gain.value = g
        src.connect(shape).connect(amp).connect(this.gain)
        start(src)
        if (sway) {
          // Two slow waves that never line up, so the wind does not sound like a loop.
          for (const [period, share] of [[sway.every, 0.6], [sway.every * 0.37, 0.4]]) {
            const lfo = ctx.createOscillator()
            const depth = ctx.createGain()
            lfo.frequency.value = 1 / period
            depth.gain.value = g * sway.depth * share
            lfo.connect(depth).connect(amp.gain)
            start(lfo)
          }
        }
        return amp
      },
      hum: ({ f, g, type = 'sine', lp }) => {
        const osc = ctx.createOscillator()
        osc.type = type
        osc.frequency.value = f
        const amp = ctx.createGain()
        amp.gain.value = g
        if (lp) {
          const shape = ctx.createBiquadFilter()
          shape.type = 'lowpass'
          shape.frequency.value = lp
          osc.connect(shape).connect(amp)
        } else osc.connect(amp)
        amp.connect(this.gain)
        start(osc)
        return amp
      },
      sometimes: (min, max, play) => {
        this.events.push({ min, max, play, next: ctx.currentTime + min * (0.3 + Math.random() * 0.7) })
      },
      onMoment: (fn) => {
        this.watchers.push(fn)
      },
    })
  }

  /** Everything the bed plays goes through its own fader, so it leaves with the area. */
  private out = (gain = 1): Out => ({
    ctx: this.mixer.ctx,
    bus: this.gain,
    reverb: this.mixer.reverb,
    noise: this.mixer.noise,
    t: this.mixer.ctx.currentTime + 0.02,
    gain,
    pitch: 1,
  })

  update(target: number, moment: Moment | null) {
    const now = this.mixer.ctx.currentTime
    if (Math.abs(target - this.level) > 0.01 || (target !== this.level && (target === 0 || target === 1))) {
      this.level = target
      this.gain.gain.setTargetAtTime(target, now, 0.25)
    }
    if (target < 0.3) return
    for (const e of this.events) {
      if (now < e.next) continue
      e.next = now + e.min + Math.random() * (e.max - e.min)
      e.play(this.out())
    }
    if (moment) this.watchers.forEach((fn) => fn(moment, now, this.out))
  }

  stop() {
    this.sources.forEach((s) => {
      s.stop()
      s.disconnect()
    })
    this.gain.disconnect()
  }
}
