import { useEffect, useRef, type KeyboardEvent, type PointerEvent } from 'react'
import { conductor, onFrame, pressButton } from '../world/conductor/conductor'
import { useStarted, useTouchMode } from '../world/conductor/hooks'
import { resolve, zoneSegment } from '../world/conductor/timeline'
import { currentAction } from '../world/actions'
import ArrowIcon from './ArrowIcon'
import s from './TouchControls.module.css'

/** No walking tips by the flag at the last stop: there is nowhere left to walk. */
const finale = zoneSegment('contact')
const LAST_STOP = finale.start + (finale.end - finale.start) * 0.6

/** Seconds of walking before the "hold to walk" tip is considered learned. */
const LEARNED_AFTER = 1.2
/** Seconds standing still before the tip comes back. */
const RETURN_AFTER = 6

function WalkButton({ dir, label }: { dir: 1 | -1; label: string }) {
  const down = (el: HTMLElement) => {
    pressButton(dir, true)
    el.dataset.pressed = 'true'
  }
  const up = (el: HTMLElement) => {
    pressButton(dir, false)
    el.dataset.pressed = 'false'
  }
  return (
    <button
      type="button"
      className={s.button}
      data-dir={dir > 0 ? 'forward' : 'back'}
      data-pressed="false"
      aria-label={label}
      onPointerDown={(e: PointerEvent<HTMLButtonElement>) => {
        e.preventDefault()
        // Keep receiving the release even if the finger slides off the button.
        try {
          e.currentTarget.setPointerCapture(e.pointerId)
        } catch {
          // Capture can fail for pointers the browser no longer tracks; holding still works.
        }
        down(e.currentTarget)
      }}
      onPointerUp={(e) => up(e.currentTarget)}
      onPointerCancel={(e) => up(e.currentTarget)}
      onLostPointerCapture={(e) => up(e.currentTarget)}
      onContextMenu={(e) => e.preventDefault()}
      onKeyDown={(e: KeyboardEvent<HTMLButtonElement>) => {
        if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) {
          e.preventDefault()
          down(e.currentTarget)
        }
      }}
      onKeyUp={(e) => {
        if (e.key === 'Enter' || e.key === ' ') up(e.currentTarget)
      }}
      onBlur={(e) => up(e.currentTarget)}
    >
      <ArrowIcon dir={dir} />
    </button>
  )
}

/**
 * On-screen walk buttons for touch screens, shown once the journey has started. Holding one
 * is exactly like holding the matching arrow key. They stay see-through until pressed, and a
 * tip points at the forward button until the reader has walked with it.
 */
export default function TouchControls() {
  const started = useStarted()
  const touch = useTouchMode()
  const ref = useRef<HTMLDivElement>(null)
  const visible = started && touch

  useEffect(() => {
    const el = ref.current
    if (!el) return
    let tip = false
    let locked = false
    let learned = false
    let walked = 0
    let idle = 0
    let last = performance.now()
    return onFrame(() => {
      const now = performance.now()
      const dt = Math.min((now - last) / 1000, 0.1)
      last = now
      const moving = conductor.input !== 0
      if (moving) {
        walked += dt
        idle = 0
        if (walked > LEARNED_AFTER) learned = true
      } else {
        idle += dt
      }
      const settled =
        conductor.started &&
        !conductor.traveling &&
        conductor.snap.phase === 'none' &&
        resolve(conductor.smooth).segment.kind === 'zone' &&
        conductor.smooth < LAST_STOP
      // Scene changes and jumps play out on their own; the buttons rest until he lands.
      const lock = conductor.started && conductor.traveling
      if (lock !== locked) {
        locked = lock
        el.dataset.locked = String(lock)
      }
      const want = settled && !moving && !currentAction() && (!learned || idle > RETURN_AFTER)
      if (want !== tip) {
        tip = want
        el.dataset.tip = String(want)
        if (want) walked = 0
      }
    })
  }, [])

  return (
    <div ref={ref} className={s.controls} data-controls data-visible={visible} data-tip="false" data-locked="false">
      <WalkButton dir={-1} label="Walk back (hold)" />
      <WalkButton dir={1} label="Walk forward (hold)" />
      <span className={s.tip} aria-hidden="true">
        Hold to walk, let go to read
      </span>
    </div>
  )
}
