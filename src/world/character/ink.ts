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
  #include <common>
  #include <skinning_pars_vertex>
  uniform float thickness;
  uniform vec2 size;
  #ifdef VERTEX_INK
    attribute float ink;
  #endif
  void main() {
    vec3 transformed = position;
    vec3 objectNormal = normal;
    #ifdef USE_SKINNING
      #include <skinbase_vertex>
      #include <skinnormal_vertex>
      #include <skinning_vertex>
    #endif
    vec4 viewPosition = modelViewMatrix * vec4(transformed, 1.0);
    vec4 clipPosition = projectionMatrix * viewPosition;
    vec4 clipNormal = projectionMatrix * modelViewMatrix * vec4(objectNormal, 0.0);
    float push = 1.0;
    #ifdef FACING_FADE
      // Only push where the surface turns away from the eye, which is where the line shows. Where
      // it faces the eye, the push direction is unstable and folds tiny triangles over, leaving
      // black specks on the surface.
      vec3 viewNormal = normalize((modelViewMatrix * vec4(objectNormal, 0.0)).xyz);
      vec3 toEye = projectionMatrix[2][3] == 0.0 ? vec3(0.0, 0.0, 1.0) : normalize(-viewPosition.xyz);
      push = 1.0 - smoothstep(0.25, 0.55, dot(viewNormal, toEye));
    #endif
    #ifdef VERTEX_INK
      push *= ink;
    #endif
    // Push the back faces out along the normal by a fixed number of pixels on screen.
    float len = length(clipNormal.xy);
    vec2 dir = len > 1e-6 ? clipNormal.xy / len : vec2(0.0);
    clipPosition.xy += dir * push * thickness / size * clipPosition.w * 2.0;
    gl_Position = clipPosition;
  }
`

const fragmentShader = /* glsl */ `
  uniform vec3 color;
  void main() {
    gl_FragColor = vec4(color, 1.0);
  }
`

const materials = new Map<string, ShaderMaterial>()

/**
 * The ink material for a line weight in CSS pixels. Smooth shapes (true normals) push only where
 * they turn away from the eye; hard-edged hulls carry averaged corner normals that never turn
 * fully away, so they keep the plain push. `skinned` is for the body, whose mesh follows the joints and carries
 * a line weight per vertex (fingers get finer lines than trousers).
 */
export function inkMaterial(px: number, smooth = false, skinned = false) {
  const key = `${px}|${smooth}|${skinned}`
  let m = materials.get(key)
  if (!m) {
    m = new ShaderMaterial({
      uniforms: { thickness: { value: px }, size: inkSize, color: { value: new Color(INK) } },
      vertexShader,
      fragmentShader,
      side: BackSide,
      defines: { ...(smooth ? { FACING_FADE: '' } : {}), ...(skinned ? { VERTEX_INK: '' } : {}) },
    })
    materials.set(key, m)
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
