// Which areas are in the scene at a story position, and how clearly their far scenery shows.

import { MathUtils } from 'three'
import { resolve, zoneOrder, type ZoneId } from '../conductor/timeline'

/** Half-way through an area the one behind him steps away and the one ahead steps in. */
const HALF = 0.5
/** The far scenery of a neighbour takes this share of the area to come out of the haze. */
const CLEARS_IN = 0.38

/** The current area and its nearer neighbour, or both ends of a transition while it plays. */
export function near(u: number): string[] {
  const { segment, local } = resolve(u)
  if (segment.kind === 'transition') return [segment.transition.from, segment.transition.to]
  const i = zoneOrder.indexOf(segment.zone.id)
  const set: string[] = [segment.zone.id]
  if (local < HALF && i > 0) set.unshift(zoneOrder[i - 1])
  if (local > HALF && i < zoneOrder.length - 1) set.push(zoneOrder[i + 1])
  return set
}

/**
 * How clearly an area's far scenery shows, 0..1. Mountains and houses are seen from well inside
 * the areas beside them, so they fade with his steps instead of appearing with their area.
 */
export function presence(id: ZoneId, u: number) {
  const { segment, local } = resolve(u)
  if (segment.kind === 'transition') return segment.transition.from === id || segment.transition.to === id ? 1 : 0
  const step = zoneOrder.indexOf(id) - zoneOrder.indexOf(segment.zone.id)
  if (step === 0) return 1
  if (Math.abs(step) > 1) return 0
  return MathUtils.smoothstep(step > 0 ? local : 1 - local, HALF, HALF + CLEARS_IN)
}
