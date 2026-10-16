// Pasargad -> Parbaz. The kiosk at the end of the street keeps printing; the long receipt
// catches a gust and inflates into a paper wing that lifts him toward the ridge. In a
// puff of cloud mid-flight the paper becomes a real wing and he is suited up as a pilot.

import { GAME_SCALE, fx, lerpFraming } from '../framing'
import { RECEIPT_WING } from './layout'
import { lerp, range, smoothstep, type Choreography } from './types'

export const receiptWing: Choreography = (t, ctx) => {
  const d = ctx.driver
  d.scale = GAME_SCALE
  d.interactive = false

  const walk = smoothstep(range(t, 0, 0.18))
  const grab = range(t, 0.24, 0.42)
  const fly = range(t, 0.4, 0.9)
  const land = range(t, 0.88, 1)
  const standX = RECEIPT_WING.kioskX - 0.55

  if (t < 0.4) {
    d.position.set(lerp(ctx.start.x, standX, walk), ctx.start.y, 0)
    d.speed = walk > 0 && walk < 1 ? 1.2 : 0
    d.distance += walk > 0 && walk < 1 ? 0.01 : 0
    d.yaw = walk < 1 ? Math.PI / 2 - 0.42 : 0.5
    d.special = grab > 0 ? 'reach' : null
    d.specialWeight = Math.min(1, grab * 3)
    d.expression = grab > 0.3 ? 'surprised' : 'focused'
    if (grab > 0.4) d.position.y += (grab - 0.4) * 0.5
    fx.speed = grab > 0 ? 0.6 : 0
    fx.dirX = -1
    fx.dirY = 0
  } else {
    const k = smoothstep(fly)
    const x = lerp(standX, ctx.end.x, k)
    const y = lerp(ctx.start.y + 0.3, ctx.end.y, Math.pow(fly, 0.8)) + Math.sin(fly * Math.PI) * 2.4
    d.position.set(x, land > 0 ? lerp(y, ctx.end.y, smoothstep(land * 1.5)) : y, 0)
    d.special = 'glide'
    d.specialWeight = land > 0 ? 1 - smoothstep(land * 1.6) : 1
    d.yaw = 0.35
    d.landing = land > 0 ? Math.sin(land * Math.PI) : 0
    d.expression = fly < 0.6 ? 'happy' : 'smile'
    fx.speed = fly > 0.05 && fly < 0.9 ? 0.75 : 0
    fx.dirX = 0.8
    fx.dirY = 0.6
  }
  d.outfit = t < RECEIPT_WING.swap ? ctx.from.outfit : ctx.to.outfit

  const m = smoothstep(range(t, 0.3, 0.95))
  lerpFraming(ctx.framing, ctx.fromFraming, ctx.toFraming, m)
  const wide = Math.sin(fly * Math.PI)
  ctx.framing.view += wide * 2.2 + (t < 0.4 ? range(t, 0.1, 0.4) * 0.8 : 0)
  ctx.framing.focus.x = lerp(ctx.framing.focus.x, d.position.x + 0.8, fly > 0 && land === 0 ? 0.85 : 0)
  ctx.framing.focus.y = lerp(ctx.framing.focus.y, d.position.y + 1.6, fly > 0 && land === 0 ? 0.85 : 0)
  ctx.framing.ndcY = lerp(ctx.framing.ndcY, -0.12, Math.sin(fly * Math.PI) * 0.9)
}
