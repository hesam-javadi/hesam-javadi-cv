import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { resume } from '../data/resume'
import { checkpoints, zoneOrder, zones } from '../world/conductor/timeline'
import { teleportTo } from '../world/conductor/conductor'
import { useActiveZone } from '../world/conductor/hooks'
import s from './Hud.module.css'

const mapZones = zoneOrder.filter((id) => id !== 'hero')

export default function Hud({ onOpenPlain, hidden }: { onOpenPlain: () => void; hidden?: boolean }) {
  const active = useActiveZone()
  const activeIndex = zoneOrder.indexOf(active)
  // Moving forward through the page means moving back in time; the year rolls accordingly.
  const [prevIndex, setPrevIndex] = useState(activeIndex)
  const [goingBackInTime, setGoingBackInTime] = useState(true)
  if (prevIndex !== activeIndex) {
    setGoingBackInTime(activeIndex > prevIndex)
    setPrevIndex(activeIndex)
  }
  const year = zones[active].year

  if (hidden) return null

  return (
    <header className={s.hud} data-zone={active}>
      <button type="button" className={s.mark} onClick={() => teleportTo(0)} aria-label="Back to the start">
        HJ
      </button>

      <div className={s.year} aria-live="polite" aria-atomic="true">
        <AnimatePresence mode="popLayout" initial={false}>
          {year && (
            <motion.span
              key={year}
              className={s.yearValue}
              initial={{ y: goingBackInTime ? '-110%' : '110%', opacity: 0 }}
              animate={{ y: '0%', opacity: 1 }}
              exit={{ y: goingBackInTime ? '110%' : '-110%', opacity: 0 }}
              transition={{ type: 'spring', stiffness: 380, damping: 30 }}
            >
              {year}
            </motion.span>
          )}
        </AnimatePresence>
      </div>

      <nav className={s.map} aria-label="Resume sections">
        <ol>
          {mapZones.map((id) => {
            const index = zoneOrder.indexOf(id)
            const state = index < activeIndex ? 'done' : index === activeIndex ? 'current' : 'ahead'
            return (
              <li key={id}>
                <button
                  type="button"
                  data-state={state}
                  aria-current={state === 'current' ? 'step' : undefined}
                  onClick={() => teleportTo(checkpoints[index])}
                >
                  <span className={s.dot} aria-hidden="true" />
                  <span className={s.label}>{zones[id].hud}</span>
                </button>
              </li>
            )
          })}
        </ol>
      </nav>

      <div className={s.actions}>
        <button type="button" className={s.action} onClick={onOpenPlain} aria-label="Plain resume">
          <span className={s.long}>Plain resume</span>
          <span className={s.short}>Resume</span>
        </button>
        <a className={`${s.action} ${s.cv}`} href={resume.cvUrl} download aria-label="Download CV (PDF)">
          <span className={s.long}>Download CV</span>
          <span className={s.short}>PDF</span>
        </a>
      </div>
    </header>
  )
}
