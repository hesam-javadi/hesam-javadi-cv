// The shapes the area is built from. `Batch` merges many of them into a single mesh.

import { BufferAttribute, Color, Euler, Matrix4, Quaternion, Vector3, type BufferGeometry } from 'three'
import {
  BoxGeometry,
  CapsuleGeometry,
  CylinderGeometry,
  ExtrudeGeometry,
  ShapeGeometry,
  SphereGeometry,
  TorusGeometry,
  type Shape,
} from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries, toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js'

type Vec3 = [number, number, number]

export interface Piece {
  geometry: BufferGeometry
  color: string
  /** Its corners already have continuous normals, so its ink can follow them as they are. */
  smooth: boolean
  ink: boolean
}

interface Place {
  at?: Vec3
  turn?: Vec3
  scale?: Vec3
  /** False for details that sit on another part and need no line of their own. */
  ink?: boolean
}

function piece(geometry: BufferGeometry, color: string, smooth: boolean, { at = [0, 0, 0], turn = [0, 0, 0], scale = [1, 1, 1], ink = true }: Place): Piece {
  geometry.applyMatrix4(new Matrix4().compose(new Vector3(...at), new Quaternion().setFromEuler(new Euler(...turn)), new Vector3(...scale)))
  return { geometry, color, smooth, ink }
}

/** A rounded box. Two corner steps look round at the size these are seen. */
export const box = (size: Vec3, color: string, place: Place & { radius?: number } = {}) => {
  const radius = place.radius ?? 0.04
  return piece(new RoundedBoxGeometry(...size, radius < 0.05 ? 1 : 2, radius), color, true, place)
}
/** A plain box, for details too small for round corners. */
export const chip = (size: Vec3, color: string, place: Place = {}) => piece(new BoxGeometry(...size), color, false, { ink: false, ...place })
export const cylinder = (top: number, bottom: number, height: number, color: string, place: Place = {}, sides = 14) =>
  piece(new CylinderGeometry(top, bottom, height, sides), color, false, place)
export const ball = (radius: number, color: string, place: Place = {}) => piece(new SphereGeometry(radius, 14, 10), color, true, place)
export const capsule = (radius: number, length: number, color: string, place: Place = {}) =>
  piece(new CapsuleGeometry(radius, length, 3, 10), color, true, place)
export const ring = (radius: number, tube: number, color: string, place: Place = {}) => piece(new TorusGeometry(radius, tube, 8, 36), color, true, place)
/** A flat outline given thickness, facing the camera, its back at z = 0. */
export const plate = (shape: Shape, depth: number, color: string, place: Place = {}) =>
  piece(new ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 10 }), color, false, place)
export const flat = (shape: Shape, color: string, place: Place = {}) => piece(new ShapeGeometry(shape), color, false, { ink: false, ...place })

const color = new Color()

/** Position and normal only, without an index, so any two shapes can be merged. */
function plain(source: BufferGeometry) {
  const g = source.index ? source.toNonIndexed() : source.clone()
  for (const name of Object.keys(g.attributes)) if (name !== 'position' && name !== 'normal') g.deleteAttribute(name)
  g.clearGroups()
  return g
}

export function mergeBody(pieces: Piece[]) {
  return mergeGeometries(
    pieces.map((p) => {
      const g = plain(p.geometry)
      const count = g.attributes.position.count
      const colors = new Float32Array(count * 3)
      color.set(p.color)
      for (let i = 0; i < count; i++) color.toArray(colors, i * 3)
      return g.setAttribute('color', new BufferAttribute(colors, 3))
    }),
  )
}

export function mergeInk(pieces: Piece[]) {
  const inked = pieces.filter((p) => p.ink)
  return inked.length ? mergeGeometries(inked.map((p) => (p.smooth ? plain(p.geometry) : toCreasedNormals(plain(p.geometry), Math.PI)))) : null
}
