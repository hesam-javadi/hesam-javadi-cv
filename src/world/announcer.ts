// Watches the story position and announces what happened since the last frame: entering an
// area, leaving the ground, landing, a scene change and its named moments. The director calls
// it once a frame. A section jump only announces the area he arrives in.

import { conductor } from './conductor/conductor'
import { FINISH, airPeak, samplePath, type Segment } from './conductor/timeline'
import { emit, onWorldEvent } from './events'
import { cuesOf } from './transitions'
import { visit } from './visit'

let last: Segment | null = null
let lastLocal = 0
/** The airborne leg he was on last frame, -1 on the ground. */
let lastAir = -1
let jumped = false

onWorldEvent((e) => {
  if (e.type === 'teleported') jumped = true
})

export function announce(segment: Segment, local: number) {
  const dir = conductor.direction
  const entered = segment !== last

  if (segment.kind === 'zone') {
    const { zone } = segment
    const sample = samplePath(zone, local)
    if (entered && zone.id !== 'hero') emit({ type: 'zone-enter', zone: zone.id })
    const wasAir = entered || jumped ? -1 : lastAir
    if (sample.air !== wasAir && !jumped) {
      if (wasAir >= 0) emit({ type: 'land', zone: zone.id, height: Math.max(0, airPeak(zone, wasAir) - sample.y) })
      if (sample.air >= 0) emit({ type: 'takeoff', zone: zone.id, height: Math.max(0, airPeak(zone, sample.air) - sample.y) })
    }
    lastAir = sample.air
    if (zone.id === 'contact' && local >= FINISH && conductor.snap.phase === 'none' && !visit.has('finished')) {
      visit.set('finished', true)
      emit({ type: 'finish' })
    }
  } else {
    const scene = segment.transition.id
    if (entered && !jumped) emit({ type: 'scene-start', scene, dir })
    if (!jumped) {
      const from = entered ? (dir > 0 ? 0 : 1) : lastLocal
      for (const { at, cue } of cuesOf(scene)) {
        if (dir > 0 ? from < at && local >= at : from > at && local <= at) emit({ type: 'scene-cue', scene, cue, dir })
      }
    }
    lastAir = -1
  }

  last = segment
  lastLocal = local
  jumped = false
}
