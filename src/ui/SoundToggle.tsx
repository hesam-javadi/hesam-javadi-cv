import { useSyncExternalStore, type MouseEvent } from 'react'
import { isSoundOn, onSoundChange, setSoundOn } from '../audio'
import s from './SoundToggle.module.css'

/** Turns all game sound on or off. The choice is remembered for the next visit. */
export default function SoundToggle() {
  const on = useSyncExternalStore(onSoundChange, isSoundOn, () => true)
  const press = (e: MouseEvent<HTMLButtonElement>) => {
    setSoundOn(!on)
    // After a mouse click, give Space back to him (see Hud's section links).
    if (e.detail > 0) e.currentTarget.blur()
  }
  return (
    <button type="button" className={s.toggle} aria-label="Sound" aria-pressed={on} title={on ? 'Turn sound off' : 'Turn sound on'} onClick={press}>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
        <path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" fill="currentColor" />
        <path className={s.waves} d="M15.5 9.2a4 4 0 0 1 0 5.6M18.2 6.6a7.6 7.6 0 0 1 0 10.8" />
        <path className={s.cross} d="m16 9.5 5 5m0-5-5 5" />
      </svg>
    </button>
  )
}
