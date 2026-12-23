// Everything that happens in the world, announced once. Sound, effects and reactions listen
// here and never reach into the areas or the character. An event fires once per real
// crossing: a section jump announces where he lands and nothing in between.

import type { TransitionId, ZoneId } from './conductor/timeline'

export type WorldEvent =
  /** He hops on the spot (the start button, or Space with nothing to use). */
  | { type: 'jump' }
  | { type: 'teleported' }
  /** The reader tried to move on the title screen; the Start button answers. */
  | { type: 'nudge-start' }
  | { type: 'pointer-click'; x: number; y: number; onCharacter?: boolean }
  /** A foot lands while walking. Sent by the character animator. */
  | { type: 'step'; foot: 'left' | 'right'; zone: ZoneId }
  /** He leaves the ground in an area. `height` is how far he will rise, in world units. */
  | { type: 'takeoff'; zone: ZoneId; height: number }
  /** He is back on the ground in an area. `height` is how far he came down. */
  | { type: 'land'; zone: ZoneId; height: number }
  /** He is standing in an area he was not in a moment ago, on foot or by a section jump. */
  | { type: 'zone-enter'; zone: ZoneId }
  /** A scene change begins to play; `dir` is -1 when walking back through it. */
  | { type: 'scene-start'; scene: TransitionId; dir: 1 | -1 }
  /** A named moment inside a scene change (a choreography file's `cues`). */
  | { type: 'scene-cue'; scene: TransitionId; cue: string; dir: 1 | -1 }
  /** A coin is picked up, at this world position. Each coin counts once per trip. */
  | { type: 'coin'; x: number; y: number; z: number }
  /** A firework goes off at the last stop: a click, or (`auto`) one of its own. */
  | { type: 'firework'; auto: boolean }
  /** He reaches the finish flag, once per trip. */
  | { type: 'finish' }
  /** He reacts to a click on him (`id` is the reaction). Sent by the character. */
  | { type: 'reaction'; id: string }
  /** Something he can use has just come within reach. */
  | { type: 'action-ready'; id: string }
  /** The reader used it. */
  | { type: 'action'; id: string }

const listeners = new Set<(e: WorldEvent) => void>()

export function emit(e: WorldEvent) {
  listeners.forEach((fn) => fn(e))
}

export function onWorldEvent(fn: (e: WorldEvent) => void) {
  listeners.add(fn)
  return () => {
    listeners.delete(fn)
  }
}
