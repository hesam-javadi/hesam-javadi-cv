import { useEffect, useRef, useState, type MouseEvent } from 'react'
import { resume } from '../data/resume'
import { checkpoints, totalLength, zoneOrder, zones } from '../world/conductor/timeline'
import { conductor, onFrame, teleportTo } from '../world/conductor/conductor'
import { useActiveZone } from '../world/conductor/hooks'
import CoinCount from './CoinCount'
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

  // Phones: the areas open from a button, and a bar along the top edge shows how far he has come.
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLElement>(null)
  const barRef = useRef<HTMLSpanElement>(null)
  const areasRef = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    let last = ''
    return onFrame(() => {
      const k = (conductor.smooth / totalLength).toFixed(3)
      if (k === last || !barRef.current) return
      last = k
      barRef.current.style.scale = `${k} 1`
    })
  }, [])
  useEffect(() => {
    if (!open) return
    const onDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      setOpen(false)
      areasRef.current?.focus()
    }
    window.addEventListener('pointerdown', onDown)
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('pointerdown', onDown)
      window.removeEventListener('keydown', onKey)
    }
  }, [open])

  if (hidden) return null

  return (
    <header ref={rootRef} className={s.hud} data-zone={active}>
      <span className={s.progress} aria-hidden="true">
        <span ref={barRef} />
      </span>
      <button type="button" className={s.mark} onClick={(e) => jump(e, 0)} aria-label="Back to the start">
        HJ
      </button>

      <button ref={areasRef} type="button" className={s.areas} aria-expanded={open} aria-controls="areas" onClick={() => setOpen(!open)}>
        <span className="visually-hidden">Areas, now at </span>
        {active === 'hero' ? 'Areas' : zones[active].hud}
        <span className={s.chevron} aria-hidden="true" />
      </button>

      <div className={s.year} data-empty={!roll.year} data-dir={roll.back ? 'back' : 'forward'} aria-live="polite" aria-atomic="true">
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

      <CoinCount />

      <nav id="areas" className={s.map} data-open={open} aria-label="Resume sections">
        <ol>
          <li className={s.home}>
            <button
              type="button"
              data-state="done"
              onClick={(e) => {
                jump(e, 0)
                setOpen(false)
              }}
            >
              <span className={s.dot} aria-hidden="true" />
              <span className={s.label}>Start</span>
            </button>
          </li>
          {mapZones.map((id) => {
            const index = zoneOrder.indexOf(id)
            const state = index < activeIndex ? 'done' : index === activeIndex ? 'current' : 'ahead'
            return (
              <li key={id}>
                <button
                  type="button"
                  data-state={state}
                  aria-current={state === 'current' ? 'step' : undefined}
                  onClick={(e) => {
                    jump(e, checkpoints[index])
                    setOpen(false)
                  }}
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
        <button type="button" className={s.action} data-opens-plain onClick={onOpenPlain} aria-label="Plain resume">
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
