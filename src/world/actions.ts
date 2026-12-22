// The action button's other half. An area registers something the visitor can use; whichever
// one is in reach gets the button. Areas never listen for keys themselves, and nothing here
// may ever be needed to walk on.
//
//   useEffect(() => registerAction({
//     id: 'pay', zone: 'pasargad', x: 9, reach: 1.2, label: 'Pay',
//     enabled: () => !visit.has('paid'),
//     run: () => visit.set('paid', true),
//   }), [])

import { useSyncExternalStore } from 'react'
import { emit } from './events'
import type { ZoneId } from './conductor/timeline'

export interface WorldAction {
  id: string
  zone: ZoneId
  /** Where it is, in the area's own units (the same x as the area's walking path). */
  x: number
  /** How far to either side of `x` it can be used from. */
  reach: number
  /** A short verb for the button, such as "Pay". */
  label: string
  /** Leave out if it can always be used. */
  enabled?: () => boolean
  run: () => void
}

const actions = new Map<string, WorldAction>()
const listeners = new Set<() => void>()
let current: WorldAction | null = null

export function registerAction(action: WorldAction) {
  actions.set(action.id, action)
  return () => {
    if (actions.get(action.id) === action) actions.delete(action.id)
  }
}

/** Where he stands and can act, or null while he cannot (mid-jump, in a scene change, on the title). */
export type Standing = { zone: ZoneId; x: number } | null

/** Called by the conductor every frame: offers the nearest usable thing in reach. */
export function updateActions(at: Standing) {
  let best: WorldAction | null = null
  if (at) {
    let bestDistance = Infinity
    for (const a of actions.values()) {
      if (a.zone !== at.zone) continue
      const distance = Math.abs(a.x - at.x)
      if (distance > a.reach || distance >= bestDistance || (a.enabled && !a.enabled())) continue
      best = a
      bestDistance = distance
    }
  }
  if (best === current) return
  const isNew = best && best.id !== current?.id
  current = best
  listeners.forEach((fn) => fn())
  if (best && isNew) emit({ type: 'action-ready', id: best.id })
}

export const currentAction = () => current

/** Use what is in reach. False when there is nothing. */
export function runAction() {
  const action = current
  if (!action || (action.enabled && !action.enabled())) return false
  emit({ type: 'action', id: action.id })
  action.run()
  return true
}

const subscribe = (fn: () => void) => {
  listeners.add(fn)
  return () => {
    listeners.delete(fn)
  }
}

/** The action in reach, for the button. Re-renders only when it changes. */
export function useCurrentAction() {
  return useSyncExternalStore(subscribe, currentAction, () => null)
}
