// The mixer: three buses (effects, ambience, music), a shared reverb and a safety limiter.

import { makeNoise, makeRoom, type NoiseColor, type Out } from './synth'

export type BusName = 'sfx' | 'ambience' | 'music'

/** The balance of the whole game. Start here if one layer is too loud or too quiet. */
export const LEVELS: Record<BusName | 'overall', number> = {
  overall: 0.8,
  sfx: 0.75,
  ambience: 0.6,
  music: 0.5,
}

export interface Mixer {
  ctx: BaseAudioContext
  buses: Record<BusName, GainNode>
  /** Fades ambience and music together (they rest while the plain resume is open). */
  world: GainNode
  reverb: AudioNode
  /** How much of the reverb is heard; areas set it (outdoors dry, the engine room deep). */
  room: GainNode
  noise: Record<NoiseColor, AudioBuffer>
}

export function createMixer(ctx: BaseAudioContext, destination: AudioNode, withReverb: boolean): Mixer {
  const overall = ctx.createGain()
  overall.gain.value = LEVELS.overall
  const limiter = ctx.createDynamicsCompressor()
  limiter.threshold.value = -10
  limiter.knee.value = 6
  limiter.ratio.value = 12
  limiter.attack.value = 0.003
  limiter.release.value = 0.2
  overall.connect(limiter).connect(destination)

  const world = ctx.createGain()
  world.connect(overall)
  const bus = (name: BusName, into: AudioNode) => {
    const g = ctx.createGain()
    g.gain.value = LEVELS[name]
    g.connect(into)
    return g
  }
  const buses = { sfx: bus('sfx', overall), ambience: bus('ambience', world), music: bus('music', world) }

  const room = ctx.createGain()
  room.gain.value = 0.3
  room.connect(overall)
  // Weak devices skip the reverb: the send then goes nowhere.
  let reverb: AudioNode = ctx.createGain()
  if (withReverb) {
    const convolver = ctx.createConvolver()
    convolver.buffer = makeRoom(ctx)
    convolver.connect(room)
    reverb = convolver
  }
  return { ctx, buses, world, reverb, room, noise: makeNoise(ctx) }
}

export function outOn(m: Mixer, bus: BusName, t = m.ctx.currentTime, gain = 1, pitch = 1): Out {
  return { ctx: m.ctx, bus: m.buses[bus], reverb: m.reverb, noise: m.noise, t, gain, pitch }
}
