import type { TransitionId } from '../conductor/timeline'
import * as stretchFall from './stretchFall'
import * as cardSwipe from './cardSwipe'
import * as receiptWing from './receiptWing'
import * as glideDrape from './glideDrape'
import * as marketCrash from './marketCrash'
import * as craneHatch from './craneHatch'
import * as monitorPrint from './monitorPrint'
import * as paperPlane from './paperPlane'
import type { Choreography, SceneCue } from './types'

/** One authored choreography per transition, each a pure function of its local progress. */
export const choreographies: Record<TransitionId, Choreography> = {
  stretchFall: stretchFall.stretchFall,
  cardSwipe: cardSwipe.cardSwipe,
  receiptWing: receiptWing.receiptWing,
  glideDrape: glideDrape.glideDrape,
  marketCrash: marketCrash.marketCrash,
  craneHatch: craneHatch.craneHatch,
  monitorPrint: monitorPrint.monitorPrint,
  paperPlane: paperPlane.paperPlane,
}

interface Scene {
  [name: string]: unknown
  cues?: readonly SceneCue[]
}

const scenes: Record<TransitionId, Scene> = {
  stretchFall,
  cardSwipe,
  receiptWing,
  glideDrape,
  marketCrash,
  craneHatch,
  monitorPrint,
  paperPlane,
}

/**
 * Named moments of a scene change, announced as `scene-cue` events. A choreography file adds
 * its own by exporting `cues`, next to the motion they belong to. (The sounds of today's
 * scenes are timed in src/audio instead, so none of them has cues yet.)
 */
export const cuesOf = (id: TransitionId) => scenes[id].cues ?? []
