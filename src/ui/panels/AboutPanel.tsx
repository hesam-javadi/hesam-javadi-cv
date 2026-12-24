import { useEffect, useRef } from 'react'
import { resume } from '../../data/resume'
import { screenHead } from '../../world/shared'
import { onFrame } from '../../world/conductor/conductor'
import { cssVars } from '../cssVars'
import s from './AboutPanel.module.css'

const MARGIN = 16
const MIN_TOP = 96
const OFFSET = 14 // tail tip sits this far above-right (or above-left) of the head
const TAIL = 18 // tail height below the bubble box
const TAIL_INSET = 40 // horizontal distance from the bubble edge to the tail tip
const CARD_GAP = 12 // breathing room kept between the bubble and the player card
const FACE = 40 // half the width of his face on screen
const SLIDE = 28 // it is fully aside once it lacks this much room above his head
const HEAD_CLEAR = 56 // when there is no room above his head, the bubble moves this far aside

/** The longest the bubble waits, on arrival, for room behind him. */
const SETTLE_MS = 700

type Side = 'left' | 'right'
interface Rect {
  x: number
  y: number
  w: number
  h: number
}

/** Layout position in the viewport, ignoring the entrance transforms. */
function layoutRect(el: HTMLElement, out: Rect) {
  let x = 0
  let y = 0
  for (let n: HTMLElement | null = el; n; n = n.offsetParent as HTMLElement | null) {
    x += n.offsetLeft
    y += n.offsetTop
  }
  out.x = x
  out.y = y
  out.w = el.offsetWidth
  out.h = el.offsetHeight
}

export default function AboutPanel() {
  const bubbleRef = useRef<HTMLDivElement>(null)
  const cardRef = useRef<HTMLElement>(null)

  useEffect(() => {
    const el = bubbleRef.current
    const cardEl = cardRef.current
    if (!el || !cardEl) return
    const size = { w: el.offsetWidth, h: el.offsetHeight }
    const card: Rect = { x: 0, y: 0, w: 0, h: 0 }
    const measure = () => {
      size.w = el.offsetWidth
      size.h = el.offsetHeight
      layoutRect(cardEl, card)
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    ro.observe(cardEl)
    window.addEventListener('resize', measure)

    let lastTracking = ''
    let lastSide = ''
    const set = cssVars(el)
    const zone = el.closest<HTMLElement>('[data-visible]')
    let arrived = NaN
    let lastTime = 0
    let aside = 0
    const stop = onFrame(() => {
      // Nothing to place while the About panel is away.
      if (zone && zone.dataset.visible !== 'true') {
        arrived = NaN
        return
      }
      const now = performance.now()
      const fresh = Number.isNaN(arrived)
      if (fresh) arrived = now
      const tracking = screenHead.visible ? 'true' : 'false'
      if (tracking !== lastTracking) {
        el.dataset.tracking = tracking
        lastTracking = tracking
      }
      if (!screenHead.visible) {
        el.style.visibility = ''
        // Not tracking yet (the 3D scene is still loading): rest beside the player card, not on it.
        const below = card.y + card.h + CARD_GAP + size.h <= window.innerHeight - MARGIN
        set('--bx', `${below ? card.x : card.x + card.w + CARD_GAP}px`)
        set('--by', `${below ? card.y + card.h + CARD_GAP : card.y}px`)
        return
      }

      const vw = window.innerWidth
      const vh = window.innerHeight
      const { x, y } = screenHead
      const tipY = y - OFFSET
      const top = Math.min(Math.max(tipY - TAIL - size.h, MIN_TOP), Math.max(MIN_TOP, vh - size.h - MARGIN))
      // Short screens: the bubble cannot fit above him, so it sits beside his face instead of on it.
      // It slides aside as the room runs out, 0 to 1, and takes a moment over it, so a hop never makes it jump.
      const wanted = Math.min(Math.max((top + size.h - (tipY - TAIL)) / SLIDE, 0), 1)
      const dt = Math.min((now - lastTime) / 1000, 0.1)
      lastTime = now
      aside += (wanted - aside) * (fresh ? 1 : 1 - Math.exp(-14 * dt))
      const leftFor = (s: Side, slid: number) => {
        const tip = s === 'right' ? x + OFFSET : x - OFFSET
        let left = s === 'right' ? tip - TAIL_INSET : tip + TAIL_INSET - size.w
        left += ((s === 'right' ? x + HEAD_CLEAR : x - HEAD_CLEAR - size.w) - left) * slid
        // Above his head it may slide along: beside the player card, its tail still on him, it need
        // not change sides while the view catches up with him.
        const beside = card.x + card.w + CARD_GAP
        if (s === 'left' && slid < 1 && top < card.y + card.h + CARD_GAP && x > beside + TAIL_INSET) left = Math.max(left, beside)
        return Math.min(Math.max(left, MARGIN), Math.max(MARGIN, vw - size.w - MARGIN))
      }
      // Overlap area with the player card; on medium screens the bubble would otherwise
      // cover the card whenever he stands near it.
      const overlap = (left: number) => {
        const ox = Math.min(left + size.w, card.x + card.w + CARD_GAP) - Math.max(left, card.x - CARD_GAP)
        const oy = Math.min(top + size.h, card.y + card.h + CARD_GAP) - Math.max(top, card.y - CARD_GAP)
        // His face counts more: the words can wait behind the card, he cannot.
        const fx = Math.min(left + size.w, x + FACE) - Math.max(left, x - FACE)
        const fy = Math.min(top + size.h, y + FACE * 2) - Math.max(top, y)
        return Math.max(0, ox) * Math.max(0, oy) + Math.max(0, fx) * Math.max(0, fy) * 4
      }

      // Behind him, like every card, so the way ahead stays open.
      // Chosen by where it is going, not by where the slide has got to, so it never flickers across.
      const clash = overlap(leftFor('left', wanted))
      const side: Side = clash > 0 && overlap(leftFor('right', wanted)) < clash ? 'right' : 'left'
      const left = leftFor(side, aside)
      // Walking back in, the view is still catching up with him: wait for his place, not in his way.
      const waiting = side === 'right' && now - arrived < SETTLE_MS
      el.style.visibility = waiting ? 'hidden' : ''
      if (side !== lastSide) {
        el.dataset.side = side
        lastSide = side
      }

      const tipX = side === 'right' ? x + OFFSET : x - OFFSET
      const tailX = Math.min(Math.max(tipX - left, 34), Math.max(34, size.w - 34))

      set('--hx', `${x.toFixed(1)}px`)
      set('--hy', `${y.toFixed(1)}px`)
      set('--bx', `${left.toFixed(1)}px`)
      set('--by', `${top.toFixed(1)}px`)
      set('--tx', `${tailX.toFixed(1)}px`)
    })

    return () => {
      stop()
      ro.disconnect()
      window.removeEventListener('resize', measure)
    }
  }, [])

  const current = resume.experiences[0]
  const quest = current.product ? `${current.product} at ${current.company}` : current.company
  const stack = resume.skills[0].skills
    .slice(0, 3)
    .map((sk) => sk.name)
    .join(', ')

  return (
    <article className={s.root} aria-labelledby="about-title">
      <div ref={bubbleRef} className={s.bubble} data-tracking="false" data-side="left">
        <h2 id="about-title" className={s.srOnly}>
          About {resume.firstName}
        </h2>
        <p className={s.bio}>{resume.shortBio}</p>
        <details className={s.more}>
          <summary className={s.toggle}>Read my full summary</summary>
          <p className={s.summary} data-native-scroll>
            {resume.summary}
          </p>
        </details>
        <span className={s.tail} aria-hidden="true" />
      </div>

      <section ref={cardRef} className={s.card} aria-label="Player card">
        <header className={s.band}>
          <p className={s.name}>
            {resume.name}{' '}
            <span className={s.nameFa} lang="fa" dir="rtl">
              {resume.nameFa}
            </span>
          </p>
          <p className={s.level}>Player 1</p>
        </header>
        <dl className={s.stats}>
          <div>
            <dt>Role</dt>
            <dd>{resume.title}</dd>
          </div>
          <div>
            <dt>Base</dt>
            <dd>{resume.location}</dd>
          </div>
          <div>
            <dt>Experience</dt>
            <dd>{`${resume.yearsOfExperience} years`}</dd>
          </div>
          <div>
            <dt>Current quest</dt>
            <dd>{quest}</dd>
          </div>
          <div>
            <dt>Main stack</dt>
            <dd>{stack}</dd>
          </div>
        </dl>
        <div className={s.xp} aria-hidden="true">
          <span className={s.xpLabel}>XP</span>
          <span className={s.xpTrack}>
            <span className={s.xpFill} />
          </span>
        </div>
      </section>
    </article>
  )
}
