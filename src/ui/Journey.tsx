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

/** A zone's story range. Its panel is a fixed overlay that toggles `data-visible` from the conductor. */
function ZoneSection({ zone, start, end }: { zone: ZoneSpec; start: number; end: number }) {
  const panelRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = panelRef.current
    if (!el) return
    let last = ''

    // If the panel's content is taller than its box, scroll it in step with the walk, so
    // the reader sees every line by the time he reaches the end of the zone. Touching the
    // panel (or dragging its scrollbar) hands scrolling back to the reader for a few seconds.
    // The mouse wheel walks him instead, so it does not count.
    let scroller: HTMLElement | null = null
    let handsOffUntil = 0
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
      const visible = local >= zone.panel[0] && local <= zone.panel[1] ? 'true' : 'false'
      if (visible !== last) {
        el.dataset.visible = visible
        last = visible
        if (visible === 'true') findScroller()
      }
      set('--local', Math.min(Math.max(local, 0), 1).toFixed(4))
      const sc = scroller as HTMLElement | null
      if (sc && visible === 'true' && performance.now() > handsOffUntil) {
        const k = Math.min(Math.max((local - zone.panel[0] - 0.12) / (zone.panel[1] - zone.panel[0] - 0.3), 0), 1)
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
    <section id={zone.id} aria-label={zone.label} className={s.zone}>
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
