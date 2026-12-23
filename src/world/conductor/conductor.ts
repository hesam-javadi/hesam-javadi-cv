// Input-driven conductor. There is no page scroll: the story position moves only while the
// reader asks it to (holding ← or →, scrolling, swiping, or holding the on-screen buttons),
// and always at the same speed. How far or how fast someone scrolls never matters, only
// whether the input is still going: the moment it stops, he stops. The exceptions are the
// moments that cannot be paused (a scene change, a jump): once he steps into one it plays
// through to solid ground at the same speed, and the controls wait until it has.
//
// The journey begins only from the title screen's "Start the journey" button, which plays
// the opening on its own. Walking back past the first zone returns to the title screen.
// Section links teleport: he snaps away in a puff of dust and re-forms at the destination.

import { runAction, updateActions } from '../actions'
import { emit } from '../events'
import { visit } from '../visit'
import { atomicRanges, checkpoints, paceAt, resolve, totalLength, zoneWidth } from './timeline'

export { emit, onWorldEvent, type WorldEvent } from '../events'

type Listener = () => void
type Dir = -1 | 0 | 1

export interface ConductorState {
  /** Story position, in the timeline's authored units. This is what the world shows. */
  smooth: number
  /** Progress velocity in units per second (signed). */
  velocity: number
  /** Last direction he moved in. */
  direction: 1 | -1
  /** Movement the reader is asking for this frame: -1 back, 0 none, 1 forward. */
  input: Dir
  /** The journey has begun. False on the title screen until "Start the journey". */
  started: boolean
  /** True while he moves on his own: the opening walk-in, or landing a jump. */
  traveling: boolean
  /** On the title screen, the reader is trying to walk (scrolling, swiping, arrow keys) before pressing Start. */
  knocking: boolean
  /** A touch screen is in use: show the on-screen buttons and touch hints. */
  touch: boolean
  /** Start was pressed before the 3D world was ready; he sets off as soon as it is. */
  waiting: boolean
  reducedMotion: boolean
  /** Dev aid: holds the journey still so any position can be inspected. */
  freeze?: boolean
  /** Teleport effect state for the world: snapping away ('out'), re-forming ('in'), 0..1 progress. */
  snap: { phase: 'none' | 'out' | 'in'; t: number }
}

export const conductor: ConductorState = {
  smooth: 0,
  velocity: 0,
  direction: 1,
  input: 0,
  started: false,
  traveling: false,
  knocking: false,
  touch: false,
  waiting: false,
  reducedMotion: false,
  snap: { phase: 'none', t: 0 },
}

// ---------- frame subscription for DOM consumers ----------

const frameListeners = new Set<Listener>()

/** Called every frame while the conductor runs. Write styles directly here, never set React state. */
export function onFrame(fn: Listener) {
  frameListeners.add(fn)
  return () => {
    frameListeners.delete(fn)
  }
}

// ---------- speed ----------

/** Walking speed in world units per second, the same in every zone. */
export const WALK_SPEED = 3.2
/** Seconds he takes to reach that speed, and to stop. Ordinary walking only. */
const WALK_EASE = 0.15
/** Playback rate of transitions and the title screen, in story units per second. */
export const SCENE_RATE = 0.9

/** Story units per second at position `u`, so his speed on the ground never changes. */
function rateAt(u: number) {
  const { segment, local } = resolve(u)
  if (segment.kind === 'zone' && segment.zone.id !== 'hero') {
    const unitsPerStory = zoneWidth(segment.zone) / (segment.end - segment.start)
    return (paceAt(segment.zone, local) ?? WALK_SPEED) / unitsPerStory
  }
  return SCENE_RATE
}

// ---------- input ----------

/** A trackpad stream counts as held for this long after its latest event. */
const WHEEL_HOLD_MS = 170
/** A mouse wheel turns in separate notches; this long bridges the gaps when it is turned slowly. */
const NOTCH_HOLD_MS = 380
const NOTCH_GAP_MS = 45
const NOTCH_SIZE = 50
/** A swipe counts as held for this long after the finger last moved. */
const TOUCH_HOLD_MS = 130
const SNAP_OUT_MS = 380
const SNAP_IN_MS = 520

/** Held arrow keys, most recent last; the latest one wins. */
let keys: (1 | -1)[] = []
let buttonDir: Dir = 0
const wheel = { dir: 0 as Dir, until: 0, lastAt: 0, lastMag: 0, peak: 0, falls: 0, inertia: false }
const touch = { id: null as number | null, x: 0, y: 0, dir: 0 as Dir, until: 0 }
/** The opening walk-in from the title screen. */
let auto: { target: number } | null = null
/** Playing through a moment that cannot be paused: its direction and where it comes to rest. */
let lock: { dir: 1 | -1; end: number } | null = null
/** 0..1 how far into his stride he is: eases his walk in and out. */
let gait = 0
let teleport: { phase: 'out' | 'in'; start: number; target: number } | null = null
let running = false
let frame = 0
let lastTime = 0
let lastNudge = 0

const plainOpen = () => document.body.dataset.plain === 'true'

function requested(now: number): Dir {
  if (buttonDir) return buttonDir
  if (keys.length) return keys[keys.length - 1]
  if (touch.dir && now < touch.until) return touch.dir
  if (wheel.dir && now < wheel.until) return wheel.dir
  return 0
}

/** Press or release an on-screen walk button. Releasing one never cancels the other. */
export function pressButton(dir: 1 | -1, down: boolean) {
  if (down) buttonDir = dir
  else if (buttonDir === dir) buttonDir = 0
}

function releaseAll() {
  keys = []
  buttonDir = 0
  wheel.until = 0
  touch.until = 0
  touch.id = null
}

function setTouchMode(on: boolean) {
  if (conductor.touch === on) return
  conductor.touch = on
  document.documentElement.dataset.touch = String(on)
}

/** Inside a region that scrolls on its own (the plain resume, an expanded summary), and can still scroll that way. */
function scrollsNatively(target: EventTarget | null, delta: number) {
  const el = (target as Element | null)?.closest?.('[data-native-scroll]') as HTMLElement | null
  if (!el) return false
  return delta > 0 ? el.scrollTop + el.clientHeight < el.scrollHeight - 1 : el.scrollTop > 0
}

function onWheel(e: WheelEvent) {
  if (e.ctrlKey || plainOpen()) return
  const scale = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? window.innerHeight : 1
  const dx = e.deltaX * scale
  const dy = e.deltaY * scale
  const d = Math.abs(dx) > Math.abs(dy) ? dx : dy
  if (scrollsNatively(e.target, d)) return
  e.preventDefault()
  const mag = Math.abs(d)
  if (mag < 0.5) return
  const dir: Dir = d > 0 ? 1 : -1
  const now = performance.now()
  const gap = now - wheel.lastAt
  wheel.lastAt = now

  // A new stream, or a change of direction, starts fresh.
  if (dir !== wheel.dir) wheel.until = 0
  if (gap > 120 || dir !== wheel.dir) {
    wheel.peak = 0
    wheel.falls = 0
    wheel.inertia = false
  }
  // Trackpads keep sending ever-smaller deltas after the fingers lift. That glide is not the
  // reader asking to move, so once a steady decay shows up it no longer extends the hold.
  if (wheel.inertia && mag > wheel.lastMag * 1.4) wheel.inertia = false
  wheel.falls = mag < wheel.lastMag ? wheel.falls + 1 : mag > wheel.lastMag ? 0 : wheel.falls
  wheel.peak = Math.max(wheel.peak, mag)
  if (!wheel.inertia && wheel.falls >= 4 && mag < wheel.peak * 0.35 && gap < 40) wheel.inertia = true
  wheel.lastMag = mag
  wheel.dir = dir
  if (wheel.inertia) return
  const notch = gap > NOTCH_GAP_MS && mag >= NOTCH_SIZE
  wheel.until = Math.max(wheel.until, now + (notch ? NOTCH_HOLD_MS : WHEEL_HOLD_MS))
  if (!conductor.started) nudge()
}

/** Touches on panels, buttons and the HUD do their own thing; only the open scene walks him. */
function ignoresTouch(target: EventTarget | null) {
  return !!(target as Element | null)?.closest?.('article, a, button, header, [data-native-scroll], [data-controls]')
}

function onTouchStart(e: TouchEvent) {
  setTouchMode(true)
  if (plainOpen() || touch.id !== null) return
  const t = e.changedTouches[0]
  if (!t || ignoresTouch(e.target)) return
  touch.id = t.identifier
  touch.x = t.clientX
  touch.y = t.clientY
}

function onTouchMove(e: TouchEvent) {
  if (touch.id === null) return
  const t = Array.from(e.changedTouches).find((c) => c.identifier === touch.id)
  if (!t) return
  e.preventDefault()
  const dx = t.clientX - touch.x
  const dy = t.clientY - touch.y
  // Finger moving up or to the left reads like scrolling down: forward.
  const d = Math.abs(dx) > Math.abs(dy) ? -dx : -dy
  if (Math.abs(d) < 2) return
  touch.x = t.clientX
  touch.y = t.clientY
  touch.dir = d > 0 ? 1 : -1
  touch.until = performance.now() + TOUCH_HOLD_MS
  if (!conductor.started) nudge()
}

function onTouchEnd(e: TouchEvent) {
  if (touch.id === null) return
  if (Array.from(e.changedTouches).some((c) => c.identifier === touch.id)) {
    touch.id = null
    touch.until = 0
  }
}

/** Typing, or on a control that has its own use for Space. */
const usesSpace = (el: Element | null) =>
  !!el?.closest('button, summary, input, textarea, select, [contenteditable], [role="button"]')

/** Standing on solid ground with the controls his: the only time he can use things or hop. */
function canAct() {
  if (!conductor.started || teleport || auto || lock || plainOpen()) return false
  return !atomicAt(conductor.smooth)
}

/** The action button: use what is in reach, or hop if there is nothing. */
export function pressAction() {
  if (canAct() && !runAction()) emit({ type: 'jump' })
}

const FORWARD = new Set(['ArrowRight', 'KeyD', 'ArrowDown', 'PageDown'])
const BACK = new Set(['ArrowLeft', 'KeyA', 'PageUp'])
const HOP = new Set(['ArrowUp', 'KeyW'])

function onKeyDown(e: KeyboardEvent) {
  if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || plainOpen()) return
  if (e.code === 'Space') {
    if (usesSpace(document.activeElement)) return
    e.preventDefault()
    if (e.repeat) return
    if (conductor.started) pressAction()
    else startJourney()
    return
  }
  // Enter starts too, unless it belongs to a link or button.
  if (e.code === 'Enter' && !conductor.started && !document.activeElement?.closest('a') && !usesSpace(document.activeElement)) {
    e.preventDefault()
    startJourney()
    return
  }
  const hop = HOP.has(e.code)
  if (!hop && !FORWARD.has(e.code) && !BACK.has(e.code)) return
  const tag = (document.activeElement as HTMLElement | null)?.tagName
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return
  e.preventDefault()
  if (hop) {
    if (!e.repeat && canAct()) emit({ type: 'jump' })
    return
  }
  const dir = FORWARD.has(e.code) ? 1 : -1
  keys = keys.filter((k) => k !== dir)
  keys.push(dir)
  if (!conductor.started && dir === 1) nudge()
}

function onKeyUp(e: KeyboardEvent) {
  if (FORWARD.has(e.code)) keys = keys.filter((k) => k !== 1)
  if (BACK.has(e.code)) keys = keys.filter((k) => k !== -1)
}

/** Moving on the title screen does nothing but point at the Start button (at most every 700 ms). */
function nudge() {
  const now = performance.now()
  if (now - lastNudge < 700) return
  lastNudge = now
  emit({ type: 'nudge-start' })
}

// ---------- journey control ----------

let worldReady = false

/** The 3D world has drawn its first frames (or has gone away again). */
export function setWorldReady(ready: boolean) {
  worldReady = ready
  if (!ready || !conductor.waiting) return
  conductor.waiting = false
  startJourney()
}

/** Leave the title screen: he stretches, snaps, and falls into the first zone on his own. */
export function startJourney() {
  if (conductor.started) return
  if (!worldReady) {
    conductor.waiting = true
    return
  }
  visit.reset()
  // Reduced motion: he is simply there, without the stretch and the long fall.
  if (conductor.reducedMotion) {
    land(checkpoints[1])
    return
  }
  conductor.started = true
  auto = { target: checkpoints[1] }
  emit({ type: 'jump' })
}

/**
 * Snap the character away and re-form him at story position `u`. Used by the section links
 * so nobody watches him run through every zone in between. Position 0 is the title screen.
 */
export function teleportTo(u: number) {
  const target = Math.min(Math.max(u, 0), totalLength)
  auto = null
  lock = null
  if (Math.abs(target - conductor.smooth) < 0.02 && !teleport) return
  if (conductor.reducedMotion) {
    land(target)
    return
  }
  teleport = { phase: 'out', start: performance.now(), target }
}

function land(target: number) {
  conductor.smooth = target
  gait = 0
  conductor.started = target > 0
  // Never left standing mid-air: a landing inside a jump finishes it.
  const r = atomicAt(target)
  lock = r ? { dir: 1, end: restAfter(r, 1) } : null
  emit({ type: 'teleported' })
}

/** How far past an unpausable moment he comes to rest, so he stands clearly on solid ground. */
const SETTLE = 0.004

/** The unpausable moment strictly containing `u`, if any. */
function atomicAt(u: number) {
  for (const r of atomicRanges) if (u > r[0] + 0.0005 && u < r[1] - 0.0005) return r
  return null
}

function restAfter(r: [number, number], dir: 1 | -1) {
  return dir > 0 ? Math.min(r[1] + SETTLE, totalLength) : Math.max(r[0] - SETTLE, 0)
}

// ---------- frame ----------

function tick(now: number) {
  if (!running) return
  step(now)
  frame = requestAnimationFrame(tick)
}

/** One conductor frame. Exported for the dev frame-stepper (see Stage). */
export function step(now: number) {
  const dt = lastTime ? Math.min((now - lastTime) / 1000, 1 / 30) : 1 / 60
  lastTime = now
  const prev = conductor.smooth

  if (teleport) {
    const elapsed = now - teleport.start
    if (teleport.phase === 'out') {
      conductor.snap.phase = 'out'
      conductor.snap.t = Math.min(elapsed / SNAP_OUT_MS, 1)
      if (elapsed >= SNAP_OUT_MS) {
        // He is gone: move the world to the destination in one frame.
        land(teleport.target)
        teleport = { phase: 'in', start: now, target: teleport.target }
      }
    } else {
      conductor.snap.phase = 'in'
      conductor.snap.t = Math.min(elapsed / SNAP_IN_MS, 1)
      if (elapsed >= SNAP_IN_MS) {
        teleport = null
        conductor.snap.phase = 'none'
        conductor.snap.t = 0
      }
    }
    conductor.input = 0
  } else if (conductor.freeze) {
    conductor.input = 0
  } else {
    // The controls wait while an unpausable moment plays out.
    const want = conductor.started && !plainOpen() && !lock ? requested(now) : 0
    conductor.input = want
    if (want !== 0) auto = null

    let dir: Dir = lock ? lock.dir : want
    if (!dir && auto) dir = auto.target > conductor.smooth ? 1 : -1
    // Walking eases in and out. Anything that plays on its own runs at its full rate.
    let easingOut = false
    if (lock || auto) gait = 1
    else if (dir) gait = Math.min(1, (dir === conductor.direction ? gait : 0) + dt / WALK_EASE)
    else if (gait > 0) {
      gait = Math.max(0, gait - dt / WALK_EASE)
      dir = conductor.direction
      easingOut = true
    }

    if (dir) {
      let next = conductor.smooth + dir * gait * rateAt(conductor.smooth) * dt
      if (lock && (dir > 0 ? next >= lock.end : next <= lock.end)) {
        next = lock.end
        lock = null
      }
      // Stepping into a scene change or a jump (or landing straight into the next one):
      // it plays through to solid ground whatever the controls do.
      // The last step of a stop never begins one: he stays on the edge instead.
      const r = lock ? null : atomicAt(next)
      if (r && easingOut) {
        next = conductor.smooth
        gait = 0
      } else if (r) lock = { dir, end: restAfter(r, dir) }
      if (auto && !lock && (dir > 0 ? next >= auto.target : next <= auto.target)) {
        next = auto.target
        auto = null
      }
      conductor.smooth = Math.min(Math.max(next, 0), totalLength)
      conductor.direction = dir
      // Walked all the way back: the title screen, waiting for Start again.
      if (conductor.smooth <= 0) {
        conductor.started = false
        auto = null
        lock = null
        gait = 0
      }
    }
  }

  if (!Number.isFinite(conductor.smooth)) conductor.smooth = 0
  conductor.traveling = !!auto || !!lock
  conductor.knocking = !conductor.started && !teleport && !conductor.freeze && !plainOpen() && requested(now) !== 0
  conductor.velocity = teleport ? 0 : (conductor.smooth - prev) / dt
  updateActions(standing())
  frameListeners.forEach((fn) => fn())
}

/** Where he stands, in his area's own units, while he is able to use things. */
function standing() {
  if (!canAct()) return null
  const { segment, local } = resolve(conductor.smooth)
  return segment.kind === 'zone' ? { zone: segment.zone.id, x: local * zoneWidth(segment.zone) } : null
}

function onVisibility() {
  if (document.hidden) {
    cancelAnimationFrame(frame)
    frame = 0
    lastTime = 0
    releaseAll()
    return
  }
  if (running && !frame) frame = requestAnimationFrame(tick)
}

export function startConductor() {
  if (running) return
  running = true
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
  conductor.reducedMotion = motion.matches
  motion.addEventListener('change', (e) => {
    conductor.reducedMotion = e.matches
  })
  setTouchMode(window.matchMedia('(pointer: coarse)').matches)
  // A mouse on a touch laptop switches the hints back to the keyboard.
  window.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'mouse') setTouchMode(false)
  })

  window.addEventListener('wheel', onWheel, { passive: false })
  window.addEventListener('touchstart', onTouchStart, { passive: true })
  window.addEventListener('touchmove', onTouchMove, { passive: false })
  window.addEventListener('touchend', onTouchEnd, { passive: true })
  window.addEventListener('touchcancel', onTouchEnd, { passive: true })
  window.addEventListener('keydown', onKeyDown)
  window.addEventListener('keyup', onKeyUp)
  window.addEventListener('blur', releaseAll)
  document.addEventListener('visibilitychange', onVisibility)
  frame = requestAnimationFrame(tick)

  if (import.meta.env.DEV) {
    const setU = (u: number) => {
      teleport = null
      auto = null
      lock = null
      gait = 0
      conductor.smooth = Math.min(Math.max(u, 0), totalLength)
      conductor.started = conductor.smooth > 0
    }
    Object.assign(window, { __conductor: conductor, __setU: setU })
    // ?u=<story position> holds the journey still at that position.
    const u = new URLSearchParams(window.location.search).get('u')
    if (u !== null) {
      conductor.freeze = true
      setU(Number(u))
    }
  }
}
