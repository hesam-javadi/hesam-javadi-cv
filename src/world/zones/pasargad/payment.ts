// The payment the visitor can make at the counter. The first one plays as he walks by; this is
// the one behind the "Pay" button: the card taps, the message runs along the route to the bank
// and back, the terminal says "Approved" and prints.

import { DOCKED } from '../../../ui/layout'
import { visit } from '../../visit'
import { hesamX } from './progress'
import { clamp01 } from '../kit'

/** Seconds. The sound designer's Pay sound follows the same times. */
const TAP = 0.3
const REACHED_BANK = 1.1
const BACK = 1.9
const LENGTH = 2.4

// From just past the terminal, where he no longer hides it, to the end of the raised pavement.
const FROM = 22.55
const TO = 23.9
export const PAY_X = (FROM + TO) / 2
export const PAY_REACH = (TO - FROM) / 2
/** A phone shows about two units either side of him; beyond this the terminal is off its screen. */
const TO_ON_PHONE = 23.35
/** Behind this he has left the counter, and the paid receipt gives way to the walk's own state. */
const LEFT_COUNTER = 22

let running = false
/** Scene clock at the start; NaN until the first frame after the press. */
let startedAt = Number.NaN
let elapsed = 0
/** He paid with the button and is still around: the receipt stays. */
let paid = false

const phone = window.matchMedia(DOCKED)

export const canPay = () => !running && (!phone.matches || hesamX() <= TO_ON_PHONE)

export const hasPaid = () => paid

export function pay() {
  running = true
  startedAt = Number.NaN
  elapsed = 0
}

function finish() {
  running = false
  paid = true
  visit.set('pep-payments', Number(visit.get('pep-payments') ?? 0) + 1)
}

/** Once a frame. Walking away finishes the payment at once. */
export function updatePayment(time: number) {
  if (!running) {
    if (hesamX() < LEFT_COUNTER) paid = false
    return
  }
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
