// What the visitor has done on this trip. It lives in the page only: nothing is stored or
// sent, and a new trip from the title screen starts clean. Props read it every frame, so
// walking back finds things the way they were left.

import { useSyncExternalStore } from 'react'

export type VisitValue = string | number | boolean

const facts = new Map<string, VisitValue>()
const listeners = new Set<() => void>()
const changed = () => listeners.forEach((fn) => fn())

export const visit = {
  has: (key: string) => facts.has(key),
  get: (key: string) => facts.get(key),
  set(key: string, value: VisitValue) {
    if (facts.get(key) === value) return
    facts.set(key, value)
    changed()
  },
  /** Forget everything; called when the journey starts from the title screen. */
  reset() {
    if (!facts.size) return
    facts.clear()
    changed()
  },
  subscribe(fn: () => void) {
    listeners.add(fn)
    return () => {
      listeners.delete(fn)
    }
  },
}

/** One remembered fact, for DOM components. */
export function useVisit(key: string) {
  return useSyncExternalStore(visit.subscribe, () => facts.get(key), () => undefined)
}
