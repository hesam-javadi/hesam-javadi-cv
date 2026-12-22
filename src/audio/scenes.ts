// What each scene change sounds like: a sound and the moment (0..1 through the scene) it
// starts, matched to the choreography of the same name in world/transitions.
//
// Scene changes also play backwards when the visitor walks back. Most of these work either
// way; `forward` marks the ones that would make no sense in reverse.

import type { TransitionId } from '../world/conductor/timeline'
import type { SoundId } from './sounds'

export interface SceneCue {
  at: number
  play: SoundId
  gain?: number
  pitch?: number
  forward?: boolean
}

export const scenes: Record<TransitionId, SceneCue[]> = {
  stretchFall: [
    { at: 0.02, play: 'stretch', forward: true },
    { at: 0.55, play: 'snap' },
    { at: 0.67, play: 'fall', forward: true },
    { at: 0.935, play: 'thud' },
  ],
  cardSwipe: [
    { at: 0.02, play: 'slide' },
    { at: 0.44, play: 'swipe' },
    { at: 0.59, play: 'approved', forward: true },
    { at: 0.71, play: 'eject' },
    { at: 0.9, play: 'thud', gain: 0.6 },
  ],
  receiptWing: [
    { at: 0.05, play: 'print' },
    { at: 0.18, play: 'print', forward: true },
    { at: 0.26, play: 'gust' },
    { at: 0.4, play: 'wing-open' },
    { at: 0.58, play: 'transform' },
    { at: 0.9, play: 'wing-close' },
  ],
  glideDrape: [
    { at: 0.05, play: 'wing-open' },
    { at: 0.7, play: 'drape' },
    { at: 0.77, play: 'rustle' },
    { at: 0.85, play: 'rustle' },
    { at: 0.93, play: 'transform', gain: 0.8 },
  ],
  marketCrash: [
    { at: 0.1, play: 'alarm', forward: true },
    { at: 0.16, play: 'plunge', forward: true },
    { at: 0.56, play: 'jump' },
    { at: 0.66, play: 'box' },
    { at: 0.71, play: 'tape' },
    { at: 0.765, play: 'stamp' },
    { at: 0.86, play: 'burst' },
  ],
  craneHatch: [
    { at: 0.1, play: 'winch', gain: 0.8 },
    { at: 0.26, play: 'hook' },
    { at: 0.31, play: 'hatch' },
    { at: 0.38, play: 'winch' },
    { at: 0.6, play: 'power-up', forward: true },
    { at: 0.82, play: 'thud', gain: 0.6 },
  ],
  monitorPrint: [
    { at: 0.21, play: 'dive' },
    { at: 0.43, play: 'printer' },
    { at: 0.7, play: 'page' },
    { at: 0.87, play: 'cheer', forward: true },
  ],
  paperPlane: [
    { at: 0.02, play: 'page' },
    { at: 0.07, play: 'fold' },
    { at: 0.16, play: 'jump' },
    { at: 0.25, play: 'launch', forward: true },
    { at: 0.52, play: 'transform' },
    { at: 0.97, play: 'thud', gain: 0.5 },
  ],
}
