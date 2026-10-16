import { useEffect, useRef } from 'react'
import { resume } from '../data/resume'
import { conductor, onFrame, onWorldEvent, startJourney } from '../world/conductor/conductor'
import { useStarted } from '../world/conductor/hooks'
import { segments, STRETCH_END } from '../world/conductor/timeline'
import ArrowIcon from './ArrowIcon'
import { cssVars } from './cssVars'
import s from './Hero.module.css'

export default function Hero() {
  const rootRef = useRef<HTMLDivElement>(null)
  const startRef = useRef<HTMLButtonElement>(null)
  const started = useStarted()

  useEffect(() => {
    const el = rootRef.current
    if (!el) return
    const stretch = segments[1]
    const set = cssVars(el)
    let shown = ''
    return onFrame(() => {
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

  return (
    <section id="top" className={s.hero} aria-labelledby="hero-name">
      <div ref={rootRef} className={s.sticky} data-started={started}>
        <div className={s.copy}>
          <p className={s.headline}>{resume.headline}</p>
          <div className={s.start} inert={started}>
            <button ref={startRef} type="button" className={s.startButton} onClick={startJourney}>
              <span>Start the journey</span>
              <ArrowIcon dir={1} className={s.startArrow} />
            </button>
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
                to walk back. Scrolling works too.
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
                to walk back.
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
