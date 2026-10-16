import type { TransitionId } from '../conductor/timeline'
import { stretchFall } from './stretchFall'
import { cardSwipe } from './cardSwipe'
import { receiptWing } from './receiptWing'
import { glideDrape } from './glideDrape'
import { marketCrash } from './marketCrash'
import { craneHatch } from './craneHatch'
import { monitorPrint } from './monitorPrint'
import { paperPlane } from './paperPlane'
import type { Choreography } from './types'

/** One authored choreography per transition, each a pure function of its local progress. */
export const choreographies: Record<TransitionId, Choreography> = {
  stretchFall,
  cardSwipe,
  receiptWing,
  glideDrape,
  marketCrash,
  craneHatch,
  monitorPrint,
  paperPlane,
}
