// Kasbotech -> Rahkar. A market crash: he steps onto a red candle that plunges like an
// elevator, hops into an open cardboard box on a conveyor, the box is taped and stamped
// "Shipped", rides along, and bursts open with him in a hi-vis vest.

import { GAME_SCALE, fx, lerpFraming } from '../framing'
import { MARKET_CRASH } from './layout'
import { lerp, range, smoothstep, type Choreography } from './types'

export const marketCrash: Choreography = (t, ctx) => {
  const d = ctx.driver
  const { candleX, boxX, boxEndX, floorY } = MARKET_CRASH
  d.scale = GAME_SCALE
  d.interactive = false
  const step = range(t, 0, 0.12)
  const drop = range(t, 0.12, 0.55)
  const hop = range(t, 0.55, 0.66)
  const ride = range(t, 0.68, 0.86)
  const burst = range(t, 0.86, 1)
  const boxTop = floorY + 1.1
  const candleBottom = floorY + 1.4

  let x: number
  let y = ctx.start.y
  if (t < 0.12) {
    x = lerp(ctx.start.x, candleX, smoothstep(step))
    d.speed = 1.4
    d.distance += 0.02
    d.yaw = Math.PI / 2 - 0.42
  } else if (t < 0.55) {
    x = candleX
    y = lerp(ctx.start.y, candleBottom, drop * drop * drop)
    d.special = 'crouch'
    d.specialWeight = Math.min(1, drop * 6)
    d.expression = 'surprised'
    d.yaw = 0.4
    fx.speed = drop > 0.1 ? Math.min(1.2, drop * 1.6) : 0
    fx.dirX = 0
    fx.dirY = -1
  } else if (t < 0.68) {
    x = lerp(candleX, boxX, smoothstep(hop))
    y = lerp(candleBottom, boxTop - 0.85, hop) + Math.sin(hop * Math.PI) * 0.9
    d.arc = hop
    d.expression = 'surprised'
    d.yaw = Math.PI / 2 - 0.42
  } else if (t < 0.86) {
    // Inside the closed box, riding the conveyor (hidden).
    x = lerp(boxX, boxEndX, smoothstep(ride))
    y = floorY - 0.45
    d.special = 'crouch'
    d.specialWeight = 1
  } else {
    x = lerp(boxEndX, ctx.end.x, smoothstep(burst))
    y = lerp(boxTop - 0.6, ctx.end.y, burst) + Math.sin(burst * Math.PI) * 1.3
    d.arc = burst < 1 ? burst : -1
    d.landing = burst > 0.85 ? Math.sin(((burst - 0.85) / 0.15) * Math.PI) : 0
    d.expression = 'happy'
    d.yaw = Math.PI / 2 - 0.42
  }
  d.position.set(x, y, 0)
  d.outfit = t < MARKET_CRASH.swap ? ctx.from.outfit : ctx.to.outfit

  // Camera: ride the elevator down with him, then frame the conveyor.
  const m = smoothstep(range(t, 0.1, 0.9))
  lerpFraming(ctx.framing, ctx.fromFraming, ctx.toFraming, m)
  if (t > 0.1 && t < 0.62) {
    ctx.framing.focus.y = y + 1.0
    ctx.framing.focus.x = lerp(ctx.framing.focus.x, x + 0.6, 0.7)
  }
  ctx.framing.view += Math.sin(Math.min(1, t * 1.2) * Math.PI) * 1.2
}
