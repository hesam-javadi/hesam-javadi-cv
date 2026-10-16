// About -> Pasargad. A giant payment card slides in under him, carries him up to a giant
// POS terminal, he flattens like a card and gets swiped through the slot, the screen says
// APPROVED, and he pops back out dressed for fintech.

import { GAME_SCALE, fx, lerpFraming } from '../framing'
import { CARD_SWIPE } from './layout'
import { easeOutBack, lerp, range, smoothstep, type Choreography } from './types'

export const cardSwipe: Choreography = (t, ctx) => {
  const d = ctx.driver
  const { posX, slotY } = CARD_SWIPE
  d.scale = GAME_SCALE
  d.interactive = false

  // 1. Step onto the card as it slides in.
  const board = range(t, 0.0, 0.16)
  // 2. Ride up the ramp toward the terminal.
  const ride = smoothstep(range(t, 0.14, 0.44))
  // 3. Flatten and get swiped down into the slot.
  const swipe = range(t, 0.44, 0.58)
  // 4. Hidden inside while the terminal approves.
  // 5. Pop out of the top and land on the street.
  const pop = range(t, 0.7, 0.9)
  const land = range(t, 0.88, 1)

  let x: number
  let y: number
  if (t < 0.44) {
    x = lerp(ctx.start.x, posX - 0.05, ride)
    y = lerp(ctx.start.y + 0.1 * board, slotY + 0.08, smoothstep(range(ride, 0.25, 1)))
    if (board < 1) y += Math.sin(board * Math.PI) * 0.5
    d.special = board < 1 ? null : 'ride'
    d.specialWeight = 1
    d.arc = board > 0 && board < 1 ? board : -1
    d.yaw = Math.PI / 2 - 0.4
    d.expression = ride > 0.2 ? 'happy' : 'smile'
    fx.speed = ride > 0.1 && ride < 0.95 ? 0.7 : 0
    fx.dirX = 1
    fx.dirY = 0.35
  } else if (t < 0.7) {
    x = posX
    y = lerp(slotY + 0.08, slotY - 2.2, smoothstep(swipe))
    d.flatten = Math.min(1, swipe * 3)
    d.special = 'flat'
    d.specialWeight = 1
    d.yaw = Math.PI / 2
    d.snapYaw = true
    d.expression = 'surprised'
  } else {
    const arcT = pop
    x = lerp(posX, ctx.end.x, smoothstep(arcT))
    y = lerp(slotY - 1.2, ctx.end.y, arcT) + Math.sin(arcT * Math.PI) * 1.6
    if (arcT <= 0) y = slotY - 2.2
    d.flatten = Math.max(0, 1 - arcT * 4)
    d.arc = arcT > 0 && arcT < 1 ? arcT : -1
    d.yaw = Math.PI / 2 - 0.42 + (arcT < 1 ? arcT * Math.PI * 2 : 0)
    d.snapYaw = arcT > 0 && arcT < 1
    d.landing = land > 0 ? Math.sin(land * Math.PI) : 0
    d.squash = land > 0 ? 1 - Math.sin(land * Math.PI) * 0.2 : arcT < 0.2 && arcT > 0 ? easeOutBack(arcT * 5) * 0.15 + 1 : 1
    d.expression = land > 0.3 ? 'smile' : 'happy'
  }
  d.position.set(x, y, 0)

  // Camera: pull back to show the terminal, then settle on the street.
  const k = smoothstep(range(t, 0.05, 0.95))
  lerpFraming(ctx.framing, ctx.fromFraming, ctx.toFraming, k)
  const wide = Math.sin(Math.min(1, t * 1.15) * Math.PI)
  ctx.framing.view += wide * 1.6
  ctx.framing.focus.x = lerp(ctx.framing.focus.x, posX, wide * 0.8)
  ctx.framing.focus.y += wide * 0.9
}
