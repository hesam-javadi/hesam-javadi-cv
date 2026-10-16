// Rahkar -> Skills. The warehouse crane ("webhook") lowers its hook, catches him by the
// collar, a floor hatch opens and he is lowered down a dark shaft. The lights go out, the
// hoodie goes on, and the engine room's LEDs flicker on as he lands.

import { GAME_SCALE, lerpFraming } from '../framing'
import { world } from '../state'
import { CRANE_HATCH } from './layout'
import { lerp, range, smoothstep, type Choreography } from './types'

export const craneHatch: Choreography = (t, ctx) => {
  const d = ctx.driver
  const { hatchX, floorY, belowY } = CRANE_HATCH
  d.scale = GAME_SCALE
  d.interactive = false
  const walk = range(t, 0, 0.14)
  const grab = range(t, 0.26, 0.34)
  const lower = range(t, 0.36, 0.76)
  const drop = range(t, 0.76, 0.84)
  const run = range(t, 0.84, 1)

  let x: number
  let y = ctx.start.y
  if (t < 0.34) {
    x = lerp(ctx.start.x, hatchX, smoothstep(walk))
    d.speed = walk > 0 && walk < 1 ? 1.4 : 0
    d.distance += walk > 0 && walk < 1 ? 0.02 : 0
    d.yaw = walk < 1 ? Math.PI / 2 - 0.42 : 0.3
    d.special = t > 0.16 ? 'reach' : null
    d.specialWeight = Math.min(1, range(t, 0.16, 0.24) * 1)
    d.expression = t > 0.16 ? 'surprised' : 'focused'
    y += grab * 0.4
  } else if (t < 0.76) {
    x = hatchX
    y = lerp(floorY + 0.4, belowY + 0.6, smoothstep(lower))
    d.special = 'carried'
    d.specialWeight = 1
    d.yaw = 0.25
    d.expression = lower < 0.5 ? 'surprised' : 'focused'
  } else if (t < 0.84) {
    x = hatchX
    y = lerp(belowY + 0.6, belowY, drop)
    d.landing = drop > 0.6 ? Math.sin(((drop - 0.6) / 0.4) * Math.PI) : 0
    d.yaw = 0.3
  } else {
    x = lerp(hatchX, ctx.end.x, smoothstep(run))
    y = belowY
    d.speed = run > 0 && run < 1 ? 4 : 0
    d.distance += run > 0 && run < 1 ? 0.07 : 0
    d.yaw = Math.PI / 2 - 0.42
    d.expression = 'smile'
  }
  d.position.set(x, y, 0)
  d.outfit = t < CRANE_HATCH.swap ? ctx.from.outfit : ctx.to.outfit

  // Lights out in the shaft, then the engine room's dim glow.
  const dark = Math.sin(range(t, 0.42, 0.86) * Math.PI)
  world.light = Math.max(0.12, world.light - dark * 0.7)

  const m = smoothstep(range(t, 0.3, 0.95))
  lerpFraming(ctx.framing, ctx.fromFraming, ctx.toFraming, m)
  if (t > 0.3 && t < 0.86) {
    ctx.framing.focus.y = y + 0.9
    ctx.framing.focus.x = lerp(ctx.framing.focus.x, hatchX + 0.4, 0.8)
  }
}
