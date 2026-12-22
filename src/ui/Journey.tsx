import { useEffect, useRef, type ReactNode } from 'react'
import { resume, type Experience } from '../data/resume'
import { segments, type ZoneId, type ZoneSpec } from '../world/conductor/timeline'
import { conductor, onFrame } from '../world/conductor/conductor'
import Hero from './Hero'
import AboutPanel from './panels/AboutPanel'
import PasargadPanel from './panels/PasargadPanel'
import ParbazPanel from './panels/ParbazPanel'
import KasbotechPanel from './panels/KasbotechPanel'
import RahkarPanel from './panels/RahkarPanel'
import SkillsPanel from './panels/SkillsPanel'
import EducationPanel from './panels/EducationPanel'
import ContactPanel from './panels/ContactPanel'
import JobTag from './JobTag'
import { cssVars } from './cssVars'
import s from './Journey.module.css'

const jobs = new Set<ZoneId>(resume.experiences.map((e) => e.id))

const panels: Partial<Record<ZoneId, () => ReactNode>> = {
  about: () => <AboutPanel />,
  pasargad: () => <PasargadPanel />,
  parbaz: () => <ParbazPanel />,
  kasbotech: () => <KasbotechPanel />,
  rahkar: () => <RahkarPanel />,
  skills: () => <SkillsPanel />,
  education: () => <EducationPanel />,
  contact: () => <ContactPanel />,
}

/** Standing still, an empty panel fills itself in this long. */
const FILL_SECONDS = 2.2
/** Walking, the panel is complete this much sooner than the area is crossed. */
const WALK_LEAD = 1.6

/** A zone's story range. Its panel is a fixed overlay that toggles `data-visible` from the conductor. */
function ZoneSection({ zone, start, end }: { zone: ZoneSpec; start: number; end: number }) {
  const panelRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = panelRef.current
    if (!el) return
    let last = ''
    // How much of the panel has been filled in, 0..1. Walking fills it a little ahead of him,
    // and standing still fills the rest, so stopping (or jumping here) never leaves it half empty.
    let filled = 0
    let stillFor = 0
    let lastTime = performance.now()

    // If the panel's content is taller than its box, scroll it in step with the walk, so
    // the reader sees every line by the time he reaches the end of the zone. Touching the
    // panel (or dragging its scrollbar) hands scrolling back to the reader for a few seconds.
    // The mouse wheel walks him instead, so it does not count.
    let scroller: HTMLElement | null = null
    let handsOffUntil = 0
    let idleScroll = 0
    const findScroller = () => {
      scroller = null
      let best = 0
      el.querySelectorAll<HTMLElement>('*').forEach((node) => {
        const overflow = node.scrollHeight - node.clientHeight
        if (overflow > best + 4) {
          const oy = getComputedStyle(node).overflowY
          if (oy === 'auto' || oy === 'scroll') {
            best = overflow
            scroller = node
          }
        }
      })
    }
    const pause = () => {
      handsOffUntil = performance.now() + 4000
    }
    const ro = new ResizeObserver(findScroller)
    ro.observe(el)
    el.addEventListener('touchstart', pause, { passive: true })
    el.addEventListener('pointerdown', pause)
    const t = window.setTimeout(findScroller, 600)

    const set = cssVars(el)
    const off = onFrame(() => {
      // Follow what the world shows (smooth), so panels change with the character, not ahead of him.
      const local = (conductor.smooth - start) / (end - start)
      // Up for as long as he is in the area, edge to edge: wherever he comes to rest, it is there.
      const visible = local >= 0 && local <= 1 ? 'true' : 'false'
      const now = performance.now()
      const dt = Math.min((now - lastTime) / 1000, 0.1)
      lastTime = now
      if (visible !== last) {
        el.dataset.visible = visible
        last = visible
        if (visible === 'true') {
          findScroller()
          filled = 0
          stillFor = 0
        }
      }
      if (visible === 'true') {
        stillFor = conductor.input || conductor.traveling ? 0 : stillFor + dt
        if (stillFor > 0.3) filled += dt / FILL_SECONDS
        filled = Math.min(Math.max(filled, local * WALK_LEAD), 1)
        set('--local', filled.toFixed(4))
      }
      const sc = scroller as HTMLElement | null
      if (sc && visible === 'true' && now > handsOffUntil) {
        // The last card is for tapping, so it holds still.
        const walked = zone.id === 'contact' ? 0 : Math.min(Math.max((local - 0.18) / 0.58, 0), 1)
        // Standing still: leave time to read the top, then drift down slowly.
        idleScroll = Math.max(walked, stillFor > 4 && zone.id !== 'contact' ? Math.min(1, idleScroll + dt / 10) : stillFor > 0 ? idleScroll : 0)
        const k = idleScroll
        const target = (sc.scrollHeight - sc.clientHeight) * k
        sc.scrollTop += (target - sc.scrollTop) * 0.15
      }
    })
    return () => {
      off()
      ro.disconnect()
      window.clearTimeout(t)
      el.removeEventListener('touchstart', pause)
      el.removeEventListener('pointerdown', pause)
    }
  }, [start, end, zone])

  return (
    <section id={zone.id} aria-label={zone.label} className={s.zone} tabIndex={-1}>
      <div ref={panelRef} className={s.sticky} data-zone={zone.id} data-job={jobs.has(zone.id) || undefined} data-visible="false">
        {jobs.has(zone.id) && <JobTag id={zone.id as Experience['id']} />}
        {panels[zone.id]?.()}
      </div>
    </section>
  )
}

export default function Journey({ inert }: { inert?: boolean }) {
  return (
    <main id="journey" className={s.journey} inert={inert} aria-hidden={inert || undefined}>
      <Hero />
      {segments.map((seg) =>
        seg.kind === 'zone' && seg.zone.id !== 'hero' ? (
          <ZoneSection key={seg.zone.id} zone={seg.zone} start={seg.start} end={seg.end} />
        ) : null,
      )}
    </main>
  )
}
