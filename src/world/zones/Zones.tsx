import { memo, startTransition, useEffect, useState, useSyncExternalStore, type ReactNode } from 'react'
import { useFrame } from '@react-three/fiber'
import type { Group, Object3D } from 'three'
import { setAllBuilt } from '../coins'
import { SlotContext, type SlotState } from './slot'
import { conductor, onFrame } from '../conductor/conductor'
import { activeZoneAt, resolve, transitions, zoneOrder, type TransitionId, type ZoneId } from '../conductor/timeline'
import About from './About'
import Pasargad from './Pasargad'
import Parbaz from './Parbaz'
import Kasbotech from './Kasbotech'
import Rahkar from './Rahkar'
import Skills from './Skills'
import Education from './Education'
import Contact from './Contact'
import CardSwipeProps from '../transitions/props/CardSwipeProps'
import ReceiptWingProps from '../transitions/props/ReceiptWingProps'
import GlideDrapeProps from '../transitions/props/GlideDrapeProps'
import MarketCrashProps from '../transitions/props/MarketCrashProps'
import CraneHatchProps from '../transitions/props/CraneHatchProps'
import MonitorPrintProps from '../transitions/props/MonitorPrintProps'
import PaperPlaneProps from '../transitions/props/PaperPlaneProps'

const zoneWorlds: Partial<Record<ZoneId, () => ReactNode>> = {
  about: () => <About />,
  pasargad: () => <Pasargad />,
  parbaz: () => <Parbaz />,
  kasbotech: () => <Kasbotech />,
  rahkar: () => <Rahkar />,
  skills: () => <Skills />,
  education: () => <Education />,
  contact: () => <Contact />,
}

const transitionProps: Partial<Record<TransitionId, () => ReactNode>> = {
  cardSwipe: () => <CardSwipeProps />,
  receiptWing: () => <ReceiptWingProps />,
  glideDrape: () => <GlideDrapeProps />,
  marketCrash: () => <MarketCrashProps />,
  craneHatch: () => <CraneHatchProps />,
  monitorPrint: () => <MonitorPrintProps />,
  paperPlane: () => <PaperPlaneProps />,
}

/**
 * Which zones are close enough to show: the current one, plus a neighbour when the reader is
 * near that edge, and both ends of a transition while it plays.
 */
function near(u: number): string[] {
  const { segment, local } = resolve(u)
  if (segment.kind === 'transition') return [segment.transition.from, segment.transition.to]
  const i = zoneOrder.indexOf(segment.zone.id)
  const set: string[] = [segment.zone.id]
  if (local < 0.3 && i > 0) set.unshift(zoneOrder[i - 1])
  if (local > 0.7 && i < zoneOrder.length - 1) set.push(zoneOrder[i + 1])
  return set
}

/** Returned as a string key so React re-renders only when the set changes. */
function nearbyZones(): string {
  const set = new Set(near(conductor.smooth))
  return zoneOrder.filter((z) => set.has(z)).join(',')
}

const buildable = zoneOrder.filter((z) => zoneWorlds[z])

interface SlotEntry extends SlotState {
  group: Group | null
  parent: Object3D | null
}

const slots: Record<string, SlotEntry> = {}
const binders: Record<string, (g: Group | null) => void> = {}

/** Stable per-slot state. A new slot starts away from the scene until the frame loop calls it in. */
function slotState(id: string) {
  return (slots[id] ??= { active: false, group: null, parent: null })
}

/** Stable ref callback for a slot's root group: remembers where it lives, then steps it away. */
function slotBinder(id: string) {
  return (binders[id] ??= (g) => {
    const s = slotState(id)
    s.group = g
    if (!g) return
    s.parent = g.parent ?? s.parent
    if (!s.active) g.removeFromParent()
  })
}

/** Bring a slot into the live scene or take it out. Away, three.js never visits its objects. */
function setActive(s: SlotEntry, on: boolean) {
  if (s.active === on) return
  s.active = on
  const g = s.group
  if (!g || !s.parent) return
  if (on) s.parent.add(g)
  else g.removeFromParent()
}

/**
 * One built zone or set piece. Memoized so a change in which zones are nearby never
 * re-renders the zone trees themselves (that alone cost 100-250 ms per zone change).
 */
const Slot = memo(function Slot({ id, render }: { id: string; render: () => ReactNode }) {
  return (
    <SlotContext.Provider value={slotState(id)}>
      <group ref={slotBinder(id)}>{render()}</group>
    </SlotContext.Provider>
  )
})

const zoneRender = Object.fromEntries(Object.entries(zoneWorlds)) as Record<string, () => ReactNode>
const propsRender = Object.fromEntries(Object.entries(transitionProps)) as Record<string, () => ReactNode>

/** Zones not built yet, nearest to the reader first. */
function nextToBuild(built: Set<string>) {
  const here = zoneOrder.indexOf(activeZoneAt(conductor.smooth))
  return buildable
    .filter((z) => !built.has(z))
    .sort((a, b) => Math.abs(zoneOrder.indexOf(a) - here) - Math.abs(zoneOrder.indexOf(b) - here))[0]
}

/**
 * Builds every zone once and keeps it, showing only the nearby ones. Building a zone costs a
 * few hundred milliseconds of main thread, which used to land the moment he walked into it
 * and froze him mid-stride. Now the rest are built one at a time ahead of need, while he
 * stands still (or on the title screen), as low-priority work; a zone he reaches before
 * that (or teleports to) is built at once.
 */
export default function Zones() {
  const nearKey = useSyncExternalStore(onFrame, nearbyZones, () => 'hero')
  const [builtKey, setBuiltKey] = useState('')
  const built = new Set(builtKey ? builtKey.split(',') : [])
  const nearIds = nearKey.split(',')
  if (nearIds.some((z) => zoneWorlds[z as ZoneId] && !built.has(z))) {
    nearIds.forEach((z) => built.add(z))
    setBuiltKey([...built].join(','))
  }

  useFrame(() => {
    const shown = near(conductor.smooth)
    for (const id in slots) {
      const sep = id.indexOf('>')
      const on = sep < 0 ? shown.includes(id) : shown.includes(id.slice(0, sep)) && shown.includes(id.slice(sep + 1))
      setActive(slots[id], on)
    }
  }, -1)

  const pending = nextToBuild(built)
  useEffect(() => {
    setAllBuilt(!pending)
    if (!pending) return
    let timer = 0
    const tryBuild = () => {
      if (conductor.input !== 0 || conductor.traveling || conductor.snap.phase !== 'none') {
        timer = window.setTimeout(tryBuild, 400)
        return
      }
      startTransition(() => setBuiltKey((prev) => (prev ? `${prev},${pending}` : pending)))
    }
    timer = window.setTimeout(tryBuild, 250)
    return () => window.clearTimeout(timer)
  }, [pending])

  return (
    <>
      {buildable
        .filter((id) => built.has(id))
        .map((id) => (
          <Slot key={id} id={id} render={zoneRender[id]} />
        ))}
      {transitions
        .filter((t) => built.has(t.from) && built.has(t.to) && transitionProps[t.id])
        .map((t) => (
          <Slot key={t.id} id={`${t.from}>${t.to}`} render={propsRender[t.id]} />
        ))}
    </>
  )
}
