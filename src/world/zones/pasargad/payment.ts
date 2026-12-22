// The payment the visitor can make at the counter. The first one plays as he walks by; this is
// the one behind the "Pay" button: the card taps, the message runs along the route to the bank
// and back, the terminal says "Approved" and prints.

import { visit } from '../../visit'
import { hesamX } from './progress'
import { clamp01 } from '../kit'

/** Seconds. The sound designer's Pay sound follows the same times. */
const TAP = 0.3
const REACHED_BANK = 1.1
const BACK = 1.9
const LENGTH = 2.4

// Just past the terminal, where he no longer hides it, and close enough that a phone (about two
// units either side of him) still has the card, the terminal and its receipt on screen.
export const PAY_X = 22.95
export const PAY_REACH = 0.4

let running = false
/** Scene clock at the start; NaN until the first frame after the press. */
let startedAt = Number.NaN
let elapsed = 0

export const canPay = () => !running

export function pay() {
  running = true
  startedAt = Number.NaN
  elapsed = 0
}

function finish() {
  running = false
  visit.set('pep-payments', Number(visit.get('pep-payments') ?? 0) + 1)
}

/** Once a frame. Walking away finishes the payment at once. */
export function updatePayment(time: number) {
  if (!running) return
  if (Number.isNaN(startedAt)) startedAt = time
  elapsed = time - startedAt
  if (elapsed >= LENGTH || Math.abs(hesamX() - PAY_X) > PAY_REACH) finish()
}

/** How a payment made with the button looks right now, or null when none is running. */
export function paymentNow() {
  if (!running) return null
  return {
    /** The customer's card: 0 held up, 1 on the terminal. */
    tap: clamp01(elapsed / (TAP * 0.6)) * (1 - clamp01((elapsed - TAP) / TAP)),
    /** Which stop of the route the message is at (0 terminal, 3 bank), -1 before it leaves. */
    stop: elapsed < TAP ? -1 : elapsed < REACHED_BANK ? Math.min(3, Math.floor(((elapsed - TAP) / (REACHED_BANK - TAP)) * 4)) : Math.max(0, 3 - Math.floor(((elapsed - REACHED_BANK) / (BACK - REACHED_BANK)) * 4)),
    approved: elapsed >= BACK,
    /** 0..1 of the new receipt. */
    printed: clamp01((elapsed - BACK) / (LENGTH - BACK)),
  }
}
