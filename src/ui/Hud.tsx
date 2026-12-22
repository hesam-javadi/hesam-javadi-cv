import { useState, type MouseEvent } from 'react'
import { resume } from '../data/resume'
import { checkpoints, zoneOrder, zones } from '../world/conductor/timeline'
import { teleportTo } from '../world/conductor/conductor'
import { useActiveZone } from '../world/conductor/hooks'
import SoundToggle from './SoundToggle'
import s from './Hud.module.css'

const mapZones = zoneOrder.filter((id) => id !== 'hero')

/** After a mouse click, let go of the focus, so Space belongs to him again and not to this button. */
function jump(e: MouseEvent<HTMLButtonElement>, u: number) {
  teleportTo(u)
  if (e.detail > 0) e.currentTarget.blur()
}

export default function Hud({ onOpenPlain, hidden }: { onOpenPlain: () => void; hidden?: boolean }) {
  const active = useActiveZone()
  const activeIndex = zoneOrder.indexOf(active)
  const year = zones[active].year
  // The year rolls like an odometer. Moving forward through the page goes back in time, so
  // the new year drops in from above and the old one falls out below (and the other way back).
  const [roll, setRoll] = useState({ year, index: activeIndex, leaving: undefined as string | undefined, back: true, n: 0 })
  if (roll.index !== activeIndex) {
    const changed = roll.year !== year
    setRoll({
      year,
      index: activeIndex,
      leaving: changed ? roll.year : roll.leaving,
      back: changed ? activeIndex > roll.index : roll.back,
      n: changed ? roll.n + 1 : roll.n,
    })
  }

  if (hidden) return null

  return (
    <header className={s.hud} data-zone={active}>
      <button type="button" className={s.mark} onClick={(e) => jump(e, 0)} aria-label="Back to the start">
        HJ
      </button>

      <div className={s.year} data-dir={roll.back ? 'back' : 'forward'} aria-live="polite" aria-atomic="true">
        {roll.leaving && (
          <span
            key={`out-${roll.n}`}
            className={`${s.yearValue} ${s.yearOut}`}
            aria-hidden="true"
            onAnimationEnd={() => setRoll((r) => ({ ...r, leaving: undefined }))}
          >
            {roll.leaving}
          </span>
        )}
        {roll.year && (
          <span key={`in-${roll.n}`} className={roll.n > 0 ? `${s.yearValue} ${s.yearIn}` : s.yearValue}>
            {roll.year}
          </span>
        )}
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
                  onClick={(e) => jump(e, checkpoints[index])}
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
        <SoundToggle />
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
