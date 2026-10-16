// Skills -> Education. He walks up to a glowing CRT and dives into the screen. Across the
// way a printer prints a giant notebook page; he is printed behind it, and when the page
// flips over he steps out in a crewneck with a backpack.

import { GAME_SCALE, lerpFraming } from '../framing'
import { MONITOR_PRINT } from './layout'
import { lerp, range, smoothstep, type Choreography } from './types'

export const monitorPrint: Choreography = (t, ctx) => {
  const d = ctx.driver
  const { monitorX, floorY } = MONITOR_PRINT
  d.interactive = false
  const walk = range(t, 0, 0.2)
  const dive = range(t, 0.2, 0.36)
  const reveal = range(t, 0.86, 1)

  if (t < 0.2) {
    d.position.set(lerp(ctx.start.x, monitorX - 1.0, smoothstep(walk)), floorY, 0)
    d.scale = GAME_SCALE
    d.speed = walk > 0 && walk < 1 ? 1.3 : 0
    d.distance += walk > 0 && walk < 1 ? 0.02 : 0
    d.yaw = Math.PI / 2 - 0.42
    d.expression = 'focused'
  } else if (t < 0.36) {
    // Dives into the screen and shrinks away into it.
    const k = smoothstep(dive)
    d.position.set(lerp(monitorX - 1.0, monitorX, k), floorY + Math.sin(dive * Math.PI) * 0.9 + k * 0.5, lerp(0, 0.45, k))
    d.scale = GAME_SCALE * Math.max(0.02, 1 - k * 1.05)
    d.special = 'reach'
    d.specialWeight = 1
    d.yaw = Math.PI / 2 - 0.2
    d.expression = 'happy'
  } else if (t < 0.5) {
    // Inside the machine: hidden.
    d.position.set(monitorX, floorY, 0)
    d.scale = 0.0001
  } else {
    // Printed behind the page at the academy entrance, revealed when it flips.
    d.position.set(ctx.end.x, ctx.end.y, 0)
    d.scale = GAME_SCALE
    d.yaw = 0.5
    d.special = reveal > 0 && reveal < 1 ? 'celebrate' : null
    d.specialWeight = Math.sin(reveal * Math.PI)
    d.expression = reveal > 0 ? 'happy' : null
  }
  d.outfit = t < MONITOR_PRINT.swap ? ctx.from.outfit : ctx.to.outfit

  const m = smoothstep(range(t, 0.25, 0.85))
  lerpFraming(ctx.framing, ctx.fromFraming, ctx.toFraming, m)
  ctx.framing.view += Math.sin(t * Math.PI) * 1.2
}
