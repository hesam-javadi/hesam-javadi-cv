import { Vector3 } from 'three'

/** What the camera should show: a focus point placed at an NDC position with a given visible height. */
export interface Framing {
  focus: Vector3
  view: number
  ndcX: number
  ndcY: number
  fov: number
  tilt: number
}

export const makeFraming = (): Framing => ({ focus: new Vector3(), view: 5, ndcX: 0, ndcY: 0, fov: 30, tilt: 0 })

export function lerpFraming(out: Framing, a: Framing, b: Framing, t: number) {
  out.focus.lerpVectors(a.focus, b.focus, t)
  out.view = a.view + (b.view - a.view) * t
  out.ndcX = a.ndcX + (b.ndcX - a.ndcX) * t
  out.ndcY = a.ndcY + (b.ndcY - a.ndcY) * t
  out.fov = a.fov + (b.fov - a.fov) * t
  out.tilt = a.tilt + (b.tilt - a.tilt) * t
  return out
}

export function copyFraming(out: Framing, a: Framing) {
  out.focus.copy(a.focus)
  out.view = a.view
  out.ndcX = a.ndcX
  out.ndcY = a.ndcY
  out.fov = a.fov
  out.tilt = a.tilt
  return out
}

/** Live target the director writes and the camera rig follows. */
export const cameraTarget = makeFraming()

export { heroAnchor, screenHead, screenFeet, fx } from './shared'

export const CHARACTER_HEIGHT = 2.08
export const HERO_SCALE = 1
export const GAME_SCALE = 0.82
