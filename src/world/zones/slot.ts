// Every zone stays built once it exists, but only the nearby ones are part of the live scene.
// A slot is detached from the scene graph while it is away, so three.js never walks its
// thousands of objects, and the animation hooks inside it skip their work.

import { createContext, useContext } from 'react'
import { useFrame, type RootState } from '@react-three/fiber'

export interface SlotState {
  /** In the scene and animating. */
  active: boolean
}

export const SlotContext = createContext<SlotState | null>(null)

/** useFrame for zone and set-piece animation: does nothing while its slot is away. */
export function useZoneFrame(fn: (state: RootState, delta: number) => void, priority?: number) {
  const slot = useContext(SlotContext)
  useFrame((state, delta) => {
    if (slot && !slot.active) return
    fn(state, delta)
  }, priority)
}
