// The game's sound, as the rest of the game sees it. See SOUND.md for how it fits together.
//
//   startAudio()            once, at startup
//   playSound('coin')       play one sound now (does nothing while muted or locked)
//   isSoundOn, setSoundOn, onSoundChange   the mute choice, used by SoundToggle
//
// Nothing here makes sound before "Start the journey": the synthesiser itself is a separate
// download that begins when the journey does.

import { conductor, onFrame } from '../world/conductor/conductor'
import { deviceProfile } from '../world/device'
import { onWorldEvent } from '../world/events'
import type { LiveSound, PlayOptions } from './live'
import type { SoundId } from './sounds'
import { audioOutput, canHear, watchGestures } from './switch'

export { isSoundOn, onSoundChange, setSoundOn } from './switch'
export type { SoundId }

let live: LiveSound | null = null
let loading = false
let started = false

/** A sound that arrives later than this after Start is worse than none. */
const START_GRACE_MS = 700

async function load() {
  const output = audioOutput()
  if (loading || live || !output) return
  loading = true
  const askedAt = performance.now()
  try {
    const [{ LiveSound }, { createMixer }] = await Promise.all([import('./live'), import('./mixer')])
    live = new LiveSound(createMixer(output.ctx, output.master, deviceProfile().tier !== 'low'))
    if (conductor.smooth < 1 && performance.now() - askedAt < START_GRACE_MS) playSound('start')
  } catch {
    // The game is complete without sound. A later frame may try again.
    window.setTimeout(() => (loading = false), 10_000)
    return
  }
  loading = false
}

export function playSound(id: SoundId, options?: PlayOptions) {
  if (canHear()) live?.play(id, options)
}

/** Buttons and links click; the walk buttons and the page's own scene do not. */
function onClick(e: MouseEvent) {
  const el = (e.target as Element | null)?.closest?.('a, button, summary')
  if (!el || el.closest('[data-controls]')) return
  playSound(el.matches('a[download]') ? 'success' : 'click')
}

export function startAudio() {
  if (started) return
  started = true
  watchGestures()
  document.addEventListener('click', onClick)
  onWorldEvent((e) => {
    if (canHear()) live?.event(e)
  })
  let last = performance.now()
  onFrame(() => {
    const now = performance.now()
    const dt = Math.min((now - last) / 1000, 0.1)
    last = now
    if (!canHear()) return
    if (live) live.frame(dt, document.body.dataset.plain === 'true')
    else if (conductor.started && !loading) void load()
  })
}
