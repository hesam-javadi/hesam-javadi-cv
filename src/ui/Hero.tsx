import { useEffect, useRef } from 'react'
import { resume } from '../data/resume'
import { conductor, onFrame, onWorldEvent, startJourney, teleportTo } from '../world/conductor/conductor'
import { useStarted, useWaiting } from '../world/conductor/hooks'
import { checkpoints, segments, STRETCH_END, zoneOrder, zones } from '../world/conductor/timeline'
import ArrowIcon from './ArrowIcon'
import { cssVars } from './cssVars'
import { lastStop } from './lastStop'
import s from './Hero.module.css'

export default function Hero() {
  const rootRef = useRef<HTMLDivElement>(null)
  const startRef = useRef<HTMLButtonElement>(null)
  const started = useStarted()
  const waiting = useWaiting()

  useEffect(() => {
    const el = rootRef.current
    if (!el) return
    const stretch = segments[1]
    const set = cssVars(el)
    let shown = ''
    // How strongly the title screen points at the Start button. It rises while the reader
    // scrolls, swipes or presses arrows before starting, holds a moment after, then fades.
    let attention = 0
    let knockedAt = -Infinity
    let last = performance.now()
    let prompting = ''
    return onFrame(() => {
      const now = performance.now()
      const dt = Math.min((now - last) / 1000, 0.1)
      last = now
      if (conductor.knocking) knockedAt = now
      const want = !conductor.started && now - knockedAt < 2600
      attention = want ? Math.min(1, attention + dt * 3) : Math.max(0, attention - dt * (conductor.started ? 4 : 1.2))
      set('--attention', attention.toFixed(3))
      const prompt = attention > 0.01 ? 'true' : 'false'
      if (prompt !== prompting) {
        el.dataset.prompt = prompt
        prompting = prompt
      }

      // 0 while standing, rises through the stretch, 1 once the snap begins.
      const local = (conductor.smooth - stretch.start) / (stretch.end - stretch.start)
      const pull = Math.min(Math.max(local / STRETCH_END, 0), 1)
      const gone = Math.min(Math.max((local - STRETCH_END) / 0.18, 0), 1)
      set('--pull', pull.toFixed(4))
      set('--gone', gone.toFixed(4))
      const visibility = gone >= 0.999 ? 'hidden' : 'visible'
      if (visibility !== shown) {
        el.style.visibility = visibility
        shown = visibility
      }
    })
  }, [])

  // The Start button leaves with the title; hand the focus on to the first area.
  useEffect(() => {
    if (!started) return
    const at = document.activeElement
    if (!at || at === document.body || rootRef.current?.contains(at)) document.getElementById('about')?.focus({ preventScroll: true })
  }, [started])

  // Trying to walk on the title screen gives the Start button a little shake instead.
  useEffect(
    () =>
      onWorldEvent((e) => {
        const button = startRef.current
        if (e.type !== 'nudge-start' || !button) return
        button.dataset.nudge = 'false'
        void button.offsetWidth
        button.dataset.nudge = 'true'
      }),
    [],
  )

  const goOn = () => {
    if (lastStop) teleportTo(checkpoints[zoneOrder.indexOf(lastStop)])
  }

  return (
    <section id="top" className={s.hero} aria-labelledby="hero-name">
      <div ref={rootRef} className={s.sticky} data-started={started}>
        <div className={s.copy}>
          <p className={s.headline}>{resume.headline}</p>
          <div className={s.start} inert={started}>
            <div className={s.buttonWrap}>
              <button ref={startRef} type="button" className={s.startButton} data-waiting={waiting} onClick={startJourney}>
                <span>{waiting ? 'Getting ready' : 'Start the journey'}</span>
                {waiting ? <span className={s.spinner} aria-hidden="true" /> : <ArrowIcon dir={1} className={s.startArrow} />}
              </button>
              {/* Shown while the reader scrolls before starting: scrolling only walks him once he has set off. */}
              <p className={s.callout} aria-hidden="true">
                <svg className={s.calloutArrow} viewBox="0 0 64 40" focusable="false">
                  <path d="M60 30 C 44 36, 22 30, 8 14" />
                  <path d="M6 28 L 7 12 L 22 13" />
                </svg>
                <span className={s.calloutKeys}>
                  Press Start first!
                  <br />
                  Then scrolling walks him.
                </span>
                <span className={s.calloutTouch}>
                  Tap Start first!
                  <br />
                  Then swipe to walk.
                </span>
              </p>
            </div>
            {lastStop && (
              <button type="button" className={s.resume} onClick={goOn}>
                Continue from {zones[lastStop].hud}
              </button>
            )}
            <p className={s.how}>
              <span className={s.howKeys}>
                Then hold{' '}
                <kbd className={s.kbd} aria-label="right arrow">
                  <ArrowIcon dir={1} />
                </kbd>{' '}
                to walk and{' '}
                <kbd className={s.kbd} aria-label="left arrow">
                  <ArrowIcon dir={-1} />
                </kbd>{' '}
                to walk back, or scroll. Stop anywhere to read.
              </span>
              <span className={s.howTouch}>
                Then hold the{' '}
                <span className={s.pad} aria-label="forward">
                  <ArrowIcon dir={1} />
                </span>{' '}
                button to walk and{' '}
                <span className={s.pad} aria-label="back">
                  <ArrowIcon dir={-1} />
                </span>{' '}
                to walk back. Let go to read.
              </span>
            </p>
          </div>
        </div>
        <h1 id="hero-name" className={s.name}>
          <span className={s.line}>
            {resume.firstName}
            <span className={`${s.stand} ${s.standMobile}`} data-anchor="stand" aria-hidden="true" />
          </span>{' '}
          <span className={s.line}>
            {resume.lastName}
            <span className={`${s.stand} ${s.standDesktop}`} data-anchor="stand" aria-hidden="true" />
          </span>
        </h1>
      </div>
    </section>
  )
}
