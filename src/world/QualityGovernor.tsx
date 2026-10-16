// Keeps the frame rate up on slow devices by trading resolution first, then prop outlines,
// and gives them back when the device proves it has room. Throttled frames (a background
// tab, a hidden window) and one-off hitches are never taken as evidence.

import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import type { QualityLevel } from './quality'

/** Frames in one judging window (about 1.5 s at 60 Hz). */
const WINDOW = 90
/** A frame slower than this missed vsync. */
const SLOW_MS = 24
/** Frames longer than this are a stall or throttling, not a steady cost; they are skipped. */
const IGNORE_MS = 250

export default function QualityGovernor({
  levels,
  start,
  onChange,
}: {
  levels: QualityLevel[]
  start: number
  onChange: (index: number) => void
}) {
  const state = useRef({ level: start, ceiling: 0, frames: 0, slow: 0, good: 0, cooldown: 2, sinceUp: 99, last: 0 })

  useFrame(() => {
    const s = state.current
    const now = performance.now()
    const dt = now - s.last
    s.last = now
    if (document.hidden || dt <= 0 || dt > IGNORE_MS) return
    s.frames++
    if (dt > SLOW_MS) s.slow++
    if (s.frames < WINDOW) return

    const slowShare = s.slow / s.frames
    s.frames = 0
    s.slow = 0
    s.sinceUp++
    if (s.cooldown > 0) {
      s.cooldown--
      return
    }
    if (slowShare > 0.3 && s.level < levels.length - 1) {
      // Struggling. If this follows straight after a step up, that level was too much: stop probing it.
      if (s.sinceUp <= 2) s.ceiling = s.level + 1
      s.level++
      s.good = 0
      s.cooldown = 1
      onChange(s.level)
    } else if (slowShare < 0.03) {
      // Smooth for a while: try one step better (never above a level that already failed).
      if (++s.good >= 5 && s.level > s.ceiling) {
        s.level--
        s.good = 0
        s.cooldown = 1
        s.sinceUp = 0
        onChange(s.level)
      }
    } else {
      s.good = 0
    }
  })

  return null
}
