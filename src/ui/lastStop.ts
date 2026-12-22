// The area the visitor was in, kept for this browser tab only, so a reload can offer to go on
// from there. Storage can be switched off; then there is simply nothing to offer.

import { onWorldEvent } from '../world/events'
import { zoneOrder, type ZoneId } from '../world/conductor/timeline'

const KEY = 'journey-area'

function read(): ZoneId | null {
  try {
    const saved = sessionStorage.getItem(KEY) as ZoneId | null
    return saved && zoneOrder.includes(saved) && saved !== 'hero' && saved !== 'about' ? saved : null
  } catch {
    return null
  }
}

/** Where the last page load left off, read once before this one writes its own. */
export const lastStop = read()

onWorldEvent((e) => {
  if (e.type !== 'zone-enter') return
  try {
    sessionStorage.setItem(KEY, e.zone)
  } catch {
    // Nothing to remember it with.
  }
})
