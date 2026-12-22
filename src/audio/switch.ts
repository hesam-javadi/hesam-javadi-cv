// Sound on or off, and the browser's audio lock. This is the only part of the sound that
// loads with the page: it makes no sound itself. Browsers keep audio locked until the visitor
// clicks, taps or presses a key, so the audio context is created inside such a gesture.

const STORAGE_KEY = 'hesam-cv:sound'

function readChoice() {
  try {
    return window.localStorage.getItem(STORAGE_KEY) !== 'off'
  } catch {
    // Storage can be blocked; the choice then lasts for this visit only.
    return true
  }
}

let on = readChoice()
let ctx: AudioContext | null = null
let master: GainNode | null = null
let suspendTimer = 0
const listeners = new Set<() => void>()

export const isSoundOn = () => on

export function onSoundChange(fn: () => void) {
  listeners.add(fn)
  return () => {
    listeners.delete(fn)
  }
}

/** The audio clock and the master fader, once the visitor's gesture has unlocked them. */
export function audioOutput() {
  return ctx && master ? { ctx, master } : null
}

/** True while something played now would be heard. */
export const canHear = () => on && ctx?.state === 'running'

function wake() {
  if (!on || document.hidden) return
  if (!ctx || !master) {
    if (!window.AudioContext) return
    try {
      ctx = new AudioContext({ latencyHint: 'interactive' })
    } catch {
      return
    }
    master = ctx.createGain()
    master.connect(ctx.destination)
  }
  window.clearTimeout(suspendTimer)
  if (ctx.state !== 'running') void ctx.resume().catch(() => {})
  master.gain.cancelScheduledValues(ctx.currentTime)
  master.gain.setTargetAtTime(1, ctx.currentTime, 0.05)
}

function suspend() {
  void ctx?.suspend().catch(() => {})
}

export function setSoundOn(next: boolean) {
  if (on === next) return
  on = next
  try {
    window.localStorage.setItem(STORAGE_KEY, next ? 'on' : 'off')
  } catch {
    // Not remembered, but it still works for this visit.
  }
  if (next) wake()
  else if (ctx && master) {
    master.gain.cancelScheduledValues(ctx.currentTime)
    master.gain.setTargetAtTime(0, ctx.currentTime, 0.04)
    // Suspending stops all audio work, so a muted visit costs no battery.
    suspendTimer = window.setTimeout(suspend, 250)
  }
  listeners.forEach((fn) => fn())
}

/** Unlock on the first gesture, and again whenever the system has paused audio (a phone call, say). */
export function watchGestures() {
  const gesture = () => {
    if (on && ctx?.state !== 'running') wake()
  }
  // Browsers differ on which of these counts as the unlocking gesture.
  for (const type of ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown']) {
    window.addEventListener(type, gesture, { capture: true, passive: true })
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) suspend()
    else if (ctx) wake()
  })
}
