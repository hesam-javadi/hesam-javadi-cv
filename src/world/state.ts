// Live world state shared by the director, zones and transitions (kept separate from the
// director so transitions can read and adjust it without a circular import).

import { Color } from 'three'
import type { TransitionId, ZoneId } from './conductor/timeline'

export const world = {
  zoneId: 'hero' as ZoneId,
  transitionId: null as TransitionId | null,
  /** Local progress in the current segment. */
  local: 0,
  /** Ground height under the character, or NaN when there is no ground (mid-air transitions). */
  ground: 0,
  dir: 1 as 1 | -1,
  /** 0..1 how open the paraglider wing above him is (zones with `wing`). */
  wing: 0,
  /** Scene light level the light rig eases toward. */
  light: 1,
  skyTop: new Color('#f7f8fa'),
  skyBottom: new Color('#eef3fa'),
  time: 0,
}
