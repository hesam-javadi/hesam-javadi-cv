import type { BedTools } from '../ambience'
import type { Arrangement } from '../music'
import type { SoundId, Surface } from '../sounds'

/** A sound tied to a spot on the path. */
export interface Cue {
  /** Position in the area's own units, the same as its path in timeline.ts. */
  x: number
  play: SoundId
  gain?: number
  /** 1 as written, 1.5 a fifth up, 2 an octave up. */
  pitch?: number
}

/** Everything one area sounds like. Changing an area's sound means changing its one file. */
export interface AreaSound {
  /** What is underfoot. `y` is the ground's height in the area's own units. */
  surface: (x: number, y: number) => Surface
  /** 0..1 how much echo the place has. */
  echo: number
  ambience: (bed: BedTools) => void
  music: Arrangement
  /** Moments he sets off by walking forward past them. */
  cues?: Cue[]
  /** Sounds for the action button's moments, by action id. Others get a friendly "boop". */
  actions?: Record<string, SoundId>
}
