import { useEffect, useState, type CSSProperties } from 'react'
import { emit } from '../world/conductor/conductor'
import s from './ClickBurst.module.css'

interface Burst {
  id: number
  x: number
  y: number
}

const INTERACTIVE = 'a, button, input, textarea, select, label, [role="button"], [data-no-burst]'

/** Draws an ink "pop" where the pointer clicks and tells the world about it so the character can react. */
export default function ClickBurst() {
  const [bursts, setBursts] = useState<Burst[]>([])

  useEffect(() => {
    let id = 0
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
    const onDown = (e: PointerEvent) => {
      if (e.button !== 0) return
      const target = e.target as Element | null
      if (target?.closest(INTERACTIVE)) return
      emit({ type: 'pointer-click', x: e.clientX, y: e.clientY })
      if (reduced.matches) return
      const burst = { id: ++id, x: e.clientX, y: e.clientY }
      setBursts((list) => [...list.slice(-5), burst])
      window.setTimeout(() => setBursts((list) => list.filter((b) => b.id !== burst.id)), 650)
    }
    window.addEventListener('pointerdown', onDown)
    return () => window.removeEventListener('pointerdown', onDown)
  }, [])

  return (
    <div className={s.layer} aria-hidden="true">
      {bursts.map((b) => (
        <span key={b.id} className={s.burst} style={{ left: b.x, top: b.y }}>
          {Array.from({ length: 8 }, (_, i) => (
            <i key={i} style={{ '--a': `${i * 45 + (b.id % 2) * 22}deg` } as CSSProperties} />
          ))}
        </span>
      ))}
    </div>
  )
}
