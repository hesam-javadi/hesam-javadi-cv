import { useEffect, useState, useSyncExternalStore } from 'react'
import { conductor, onFrame } from './conductor'
import { activeZoneAt, type ZoneId } from './timeline'

/** Re-renders only when the active zone changes, not every frame. */
export function useActiveZone(): ZoneId {
  return useSyncExternalStore(onFrame, () => activeZoneAt(conductor.smooth), () => 'hero')
}

/** Whether the journey has begun (false on the title screen). */
export function useStarted() {
  return useSyncExternalStore(onFrame, () => conductor.started, () => false)
}

/** Start was pressed and the 3D world is still loading. */
export function useWaiting() {
  return useSyncExternalStore(onFrame, () => conductor.waiting, () => false)
}

/** Whether a touch screen is in use, so controls and hints show buttons instead of keys. */
export function useTouchMode() {
  return useSyncExternalStore(onFrame, () => conductor.touch, () => false)
}

export function useReducedMotion() {
  const [reduced, setReduced] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const fn = (e: MediaQueryListEvent) => setReduced(e.matches)
    mq.addEventListener('change', fn)
    return () => mq.removeEventListener('change', fn)
  }, [])
  return reduced
}
