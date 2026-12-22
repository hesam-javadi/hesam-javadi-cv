// Coins for this trip. Each is picked up once and stays picked up until a new trip starts.
// Jumping to an area from the menu leaves the coins on the way uncollected.

import { useSyncExternalStore } from 'react'
import { visit, useVisit } from './visit'

const placed = new Set<string>()
const listeners = new Set<() => void>()
let allBuilt = false

const key = (id: string) => `coin:${id}`

export function placeCoin(id: string) {
  placed.add(id)
  listeners.forEach((fn) => fn())
  return () => {
    placed.delete(id)
  }
}

export const hasCoin = (id: string) => visit.has(key(id))

export function collectCoin(id: string) {
  visit.set(key(id), true)
  visit.set('coins', ((visit.get('coins') as number | undefined) ?? 0) + 1)
}

/** Areas are built one by one; the total only means something once they all are. */
export function setAllBuilt(done: boolean) {
  if (allBuilt === done) return
  allBuilt = done
  listeners.forEach((fn) => fn())
}

export const useCoins = () => (useVisit('coins') as number | undefined) ?? 0

/** How many coins there are, or 0 while that is not known yet. */
export function useCoinTotal() {
  return useSyncExternalStore(
    (fn) => {
      listeners.add(fn)
      return () => {
        listeners.delete(fn)
      }
    },
    () => (allBuilt ? placed.size : 0),
    () => 0,
  )
}
