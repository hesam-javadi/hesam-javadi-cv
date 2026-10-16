// Ink outlines (inverted hulls) for the sticker look. The same technique drei's <Outlines>
// uses, made cheap for a world of hundreds of parts:
// - one shared material per line weight instead of one per outline;
// - weights in CSS pixels against a shared viewport-size uniform, so a change in resolution
//   (the quality governor) costs nothing, and resizing the window keeps every line correct;
// - the smoothed-normal hull a hard-edged shape needs is computed once per shape and shared.

import { BackSide, Color, ShaderMaterial, Vector2, type BufferGeometry } from 'three'
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js'
import { INK } from './toon'

/** Viewport size in CSS pixels, shared by every ink material; the stage keeps it current. */
export const inkSize = { value: new Vector2(1, 1) }

const vertexShader = /* glsl */ `
  uniform float thickness;
  uniform vec2 size;
  void main() {
    vec4 clipPosition = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    vec4 clipNormal = projectionMatrix * modelViewMatrix * vec4(normal, 0.0);
    // Push the back faces out along the normal by a fixed number of pixels on screen.
    vec2 offset = normalize(clipNormal.xy) * thickness / size * clipPosition.w * 2.0;
    clipPosition.xy += offset;
    gl_Position = clipPosition;
  }
`

const fragmentShader = /* glsl */ `
  uniform vec3 color;
  void main() {
    gl_FragColor = vec4(color, 1.0);
  }
`

const materials = new Map<number, ShaderMaterial>()

/** The ink material for a line weight in CSS pixels. */
export function inkMaterial(px: number) {
  let m = materials.get(px)
  if (!m) {
    m = new ShaderMaterial({
      uniforms: { thickness: { value: px }, size: inkSize, color: { value: new Color(INK) } },
      vertexShader,
      fragmentShader,
      side: BackSide,
    })
    materials.set(px, m)
  }
  return m
}

const byGeometry = new WeakMap<BufferGeometry, BufferGeometry>()
const byShape = new Map<string, BufferGeometry>()

/**
 * The hull geometry for a mesh. Smooth shapes use their own geometry; hard-edged ones (caps,
 * cones, boxes) get normals averaged across their edges so the line never splits at a corner.
 */
export function inkGeometry(source: BufferGeometry, smooth: boolean) {
  if (smooth) return source
  let hull = byGeometry.get(source)
  if (hull) return hull
  const params = (source as BufferGeometry & { parameters?: object }).parameters
  const key = params ? `${source.type}${JSON.stringify(params)}` : null
  hull = key ? byShape.get(key) : undefined
  if (!hull) {
    hull = toCreasedNormals(source, Math.PI)
    if (key) byShape.set(key, hull)
  }
  byGeometry.set(source, hull)
  return hull
}

/** Outlines never take part in picking. */
export const noRaycast = () => {}
