// Parbaz -> Kasbotech. A running forward launch off the ridge, a long glide over the
// trading floor, a landing on the first candle, and the wing collapsing over him like a
// sheet. He wriggles underneath and emerges in a trading-floor jacket.

import { GAME_SCALE, fx, lerpFraming } from '../framing'
import { GLIDE_DRAPE } from './layout'
import { lerp, range, smoothstep, type Choreography } from './types'

export const glideDrape: Choreography = (t, ctx) => {
  const d = ctx.driver
  d.scale = GAME_SCALE
  d.interactive = false
  const run = range(t, 0, 0.18)
  const glide = range(t, 0.16, 0.72)
  const settle = range(t, 0.7, 0.76)

  if (t < 0.18) {
    d.position.set(lerp(ctx.start.x, ctx.start.x + 1.6, smoothstep(run)), ctx.start.y, 0)
    d.speed = 3.6
    d.distance += 0.05
    d.yaw = Math.PI / 2 - 0.42
    d.expression = 'focused'
  } else if (t < 0.72) {
    const k = smoothstep(glide)
    const x = lerp(ctx.start.x + 1.6, ctx.end.x, k)
    const y = lerp(ctx.start.y + 0.2, ctx.end.y + 0.15, glide) + Math.sin(glide * Math.PI) * 0.9
    d.position.set(x, y, 0)
    d.special = 'glide'
    d.specialWeight = 1
    d.yaw = 0.35
    d.expression = 'happy'
    fx.speed = glide > 0.05 && glide < 0.95 ? 0.25 : 0
    fx.dirX = 0.9
    fx.dirY = -0.35
  } else {
    d.position.set(ctx.end.x, ctx.end.y, 0)
    d.landing = settle < 1 ? Math.sin(settle * Math.PI) : 0
    const covered = t > GLIDE_DRAPE.coverStart && t < GLIDE_DRAPE.coverEnd
    d.special = covered ? 'wriggle' : null
    d.specialWeight = 1
    d.yaw = 0.5
    d.expression = covered ? 'strained' : 'smile'
    if (t > GLIDE_DRAPE.coverEnd) d.squash = 1 + Math.sin(range(t, GLIDE_DRAPE.coverEnd, 1) * Math.PI) * 0.1
  }
  d.outfit = t < GLIDE_DRAPE.swap ? ctx.from.outfit : ctx.to.outfit

  const m = smoothstep(range(t, 0.1, 0.8))
  lerpFraming(ctx.framing, ctx.fromFraming, ctx.toFraming, m)
  const wide = Math.sin(glide * Math.PI)
  ctx.framing.view += wide * 2.4
  if (glide > 0 && glide < 1) {
    ctx.framing.focus.x = lerp(ctx.framing.focus.x, d.position.x + 1.2, 0.8)
    ctx.framing.focus.y = lerp(ctx.framing.focus.y, d.position.y + 1.4, 0.8)
  }
  ctx.framing.ndcY = lerp(ctx.framing.ndcY, -0.15, Math.sin(glide * Math.PI) * 0.9)
}
