import { useEffect, useRef } from 'react'
import { conductor, onFrame } from '../world/conductor/conductor'
import { resolve, zoneSegment } from '../world/conductor/timeline'
import { screenFeet, screenHead } from '../world/shared'
import { currentAction } from '../world/actions'
import { DOCKED, SIDEWAYS } from './layout'
import ArrowIcon from './ArrowIcon'
import s from './WalkHint.module.css'

/** No walking tips by the flag at the last stop: there is nowhere left to walk. */
const finale = zoneSegment('contact')
const LAST_STOP = finale.start + (finale.end - finale.start) * 0.6

/** Seconds of walking while the hint is up before it steps aside. */
const LEARNED_AFTER = 2.4
/** Seconds standing still before it comes back. */
const RETURN_AFTER = 5

/**
 * Keyboard hint for mouse-and-keyboard readers: two keycaps on the ground under his feet
 * (above his head on portrait screens, where the panel sits under him).
 * It appears when he lands in the first zone, lights the key being held, steps aside once
 * he has walked for a moment, and returns if the reader stands still for a while.
 */
export default function WalkHint() {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    let shown = false
    let everShown = false
    let walked = 0
    let idle = 0
    let last = performance.now()
    let lastInput = ''
    // Portrait docks the panel right under his feet, so there the hint floats above his head.
    const portrait = window.matchMedia(DOCKED)
    const sideways = window.matchMedia(SIDEWAYS)
    const size = { w: el.offsetWidth, h: el.offsetHeight }
    const ro = new ResizeObserver(() => {
      size.w = el.offsetWidth
      size.h = el.offsetHeight
    })
    ro.observe(el)

    const setShown = (on: boolean) => {
      if (on === shown) return
      shown = on
      el.dataset.shown = String(on)
      if (on) {
        everShown = true
        walked = 0
      } else {
        idle = 0
      }
    }

    const stop = onFrame(() => {
      const now = performance.now()
      const dt = Math.min((now - last) / 1000, 0.1)
      last = now
      const moving = conductor.input !== 0
      idle = moving ? 0 : idle + dt

      const inZone = resolve(conductor.smooth).segment.kind === 'zone'
      const eligible =
        conductor.started &&
        !conductor.touch &&
        !conductor.traveling &&
        !currentAction() &&
        conductor.snap.phase === 'none' &&
        inZone &&
        screenFeet.visible &&
        document.body.dataset.plain !== 'true'

      if (!eligible) setShown(false)
      else if (!everShown && conductor.smooth < LAST_STOP) setShown(true)
      else if (shown) {
        if (moving) walked += dt
        if (walked > LEARNED_AFTER) setShown(false)
      } else if (idle > RETURN_AFTER && conductor.smooth < LAST_STOP) setShown(true)

      const input = String(conductor.input)
      if (input !== lastInput) {
        el.dataset.input = input
        lastInput = input
      }
      if (!shown) return
      const vw = window.innerWidth
      const vh = window.innerHeight
      const x = Math.min(Math.max(screenFeet.x, size.w / 2 + 12), vw - size.w / 2 - 12)
      const y = portrait.matches && !sideways.matches
        ? Math.max(screenHead.y - size.h - 10, 84)
        : Math.min(screenFeet.y + 18, vh - size.h - 12)
      el.style.translate = `${(x - size.w / 2).toFixed(1)}px ${y.toFixed(1)}px`
    })
    return () => {
      stop()
      ro.disconnect()
    }
  }, [])

  return (
    <div ref={ref} className={s.hint} data-shown="false" data-input="0" aria-hidden="true">
      <span className={s.keys}>
        <span className={s.key} data-key="left">
          <ArrowIcon dir={-1} />
        </span>
        <span className={s.key} data-key="right">
          <ArrowIcon dir={1} />
        </span>
      </span>
      <span className={s.text}>
        <strong>Hold to walk, or scroll</strong>
        <span>Let go any time to read</span>
      </span>
    </div>
  )
}
