// Education -> Contact. A notebook page folds itself into a giant paper plane, he hops on
// and swoops up through the sky to the rooftop. On the way the wind takes the backpack and
// crewneck, and he arrives back in the white tee he started in.

import { Vector3 } from 'three'
import { GAME_SCALE, fx, lerpFraming } from '../framing'
import { PAPER_PLANE } from './layout'
import { lerp, range, smoothstep, type Choreography } from './types'

const p = new Vector3()
const tangent = new Vector3()

/** The flight curve, shared with the plane prop so rider and plane stay together. */
export function flightPoint(k: number, end: Vector3, out: Vector3) {
  const p0x = PAPER_PLANE.launchX + 0.8
  const p0y = PAPER_PLANE.floorY + 0.7
  const p1x = p0x + 3.5
  const p1y = p0y + 1.5
  const p2x = end.x - 5
  const p2y = end.y + 6
  const p3x = end.x - 0.4
  const p3y = end.y + 0.9
  const u = 1 - k
  out.set(
    u * u * u * p0x + 3 * u * u * k * p1x + 3 * u * k * k * p2x + k * k * k * p3x,
    u * u * u * p0y + 3 * u * u * k * p1y + 3 * u * k * k * p2y + k * k * k * p3y,
    0,
  )
  return out
}

export const paperPlane: Choreography = (t, ctx) => {
  const d = ctx.driver
  d.scale = GAME_SCALE
  d.interactive = false
  const board = range(t, 0.16, 0.25)
  const fly = range(t, 0.25, 0.88)
  const land = range(t, 0.88, 1)

  if (t < 0.25) {
    const sx = PAPER_PLANE.launchX + 0.8
    d.position.set(lerp(ctx.start.x, sx, smoothstep(board)), lerp(ctx.start.y, ctx.start.y + 0.75, board) + Math.sin(board * Math.PI) * 0.7, 0)
    d.arc = board > 0 && board < 1 ? board : -1
    d.special = board >= 1 ? 'sit' : null
    d.specialWeight = 1
    d.yaw = t < 0.16 ? 0.4 : Math.PI / 2 - 0.3
    d.expression = t < 0.16 ? 'surprised' : 'happy'
  } else if (t < 0.88) {
    const k = smoothstep(fly)
    flightPoint(k, ctx.end, p)
    flightPoint(Math.min(1, k + 0.02), ctx.end, tangent).sub(p)
    d.position.set(p.x, p.y + 0.05, 0)
    d.special = 'sit'
    d.specialWeight = 1
    d.yaw = Math.PI / 2 - 0.3
    d.expression = 'happy'
    fx.speed = fly > 0.05 && fly < 0.95 ? 0.85 : 0
    const len = Math.hypot(tangent.x, tangent.y) || 1
    fx.dirX = tangent.x / len
    fx.dirY = tangent.y / len
  } else {
    flightPoint(1, ctx.end, p)
    d.position.set(lerp(p.x, ctx.end.x, smoothstep(land)), lerp(p.y, ctx.end.y, land) + Math.sin(land * Math.PI) * 0.6, 0)
    d.arc = land < 1 ? land : -1
    d.landing = land > 0.8 ? Math.sin(((land - 0.8) / 0.2) * Math.PI) : 0
    d.yaw = 0.5
    d.expression = 'smile'
  }
  d.outfit = t < PAPER_PLANE.swap ? ctx.from.outfit : ctx.to.outfit

  const m = smoothstep(range(t, 0.2, 0.92))
  lerpFraming(ctx.framing, ctx.fromFraming, ctx.toFraming, m)
  if (fly > 0 && fly < 1) {
    ctx.framing.view += Math.sin(fly * Math.PI) * 2.6
    ctx.framing.focus.x = lerp(ctx.framing.focus.x, d.position.x + 1.4, 0.85)
    ctx.framing.focus.y = lerp(ctx.framing.focus.y, d.position.y + 1.2, 0.85)
    ctx.framing.ndcY = lerp(ctx.framing.ndcY, -0.1, Math.sin(fly * Math.PI) * 0.9)
  }
}
