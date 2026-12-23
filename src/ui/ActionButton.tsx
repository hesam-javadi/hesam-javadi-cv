import { useEffect, useRef, useState } from 'react'
import { onFrame, pressAction } from '../world/conductor/conductor'
import { useTouchMode } from '../world/conductor/hooks'
import { useCurrentAction } from '../world/actions'
import { screenFeet } from '../world/shared'
import { DOCKED } from './layout'
import s from './ActionButton.module.css'

/**
 * The one button for using things, shown only while something is in reach. With a keyboard it
 * sits at his feet and names the Space key; on touch screens it joins the walk buttons.
 */
export default function ActionButton() {
  const action = useCurrentAction()
  const touch = useTouchMode()
  const ref = useRef<HTMLButtonElement>(null)
  // Keep the last label while the button fades out.
  const [label, setLabel] = useState('')
  if (action && action.label !== label) setLabel(action.label)

  // Follow his feet (the touch button has a fixed place, set in CSS).
  useEffect(() => {
    const el = ref.current
    if (!el || touch || !action) return
    const docked = window.matchMedia(DOCKED)
    const place = () => {
      const w = el.offsetWidth
      const h = el.offsetHeight
      const x = Math.min(Math.max(screenFeet.x, w / 2 + 12), window.innerWidth - w / 2 - 12)
      // Docked layouts have the panel right under him, so there it sits over his feet.
      const floor = docked.matches ? screenFeet.y - h : screenFeet.y + 18
      const y = Math.min(floor, window.innerHeight - h - 14)
      el.style.left = `${(x - w / 2).toFixed(1)}px`
      el.style.top = `${y.toFixed(1)}px`
    }
    place()
    const off = onFrame(place)
    return () => {
      off()
      el.style.left = ''
      el.style.top = ''
    }
  }, [touch, action, label])

  return (
    <div data-controls>
      <button
        ref={ref}
        type="button"
        className={s.button}
        data-shown={!!action}
        data-touch={touch}
        aria-keyshortcuts="Space"
        onClick={(e) => {
          pressAction()
          // A pointer press should not leave the button holding the keyboard's focus.
          if (e.detail > 0) e.currentTarget.blur()
        }}
        onContextMenu={(e) => e.preventDefault()}
      >
        {!touch && (
          <kbd className={s.key} aria-hidden="true">
            Space
          </kbd>
        )}
        <span>{label}</span>
      </button>
      <p className="visually-hidden" aria-live="polite">
        {action ? (touch ? `${action.label}: button available` : `${action.label}: press Space`) : ''}
      </p>
    </div>
  )
}
