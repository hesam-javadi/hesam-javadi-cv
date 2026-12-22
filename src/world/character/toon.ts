import { createContext } from 'react'
import { DataTexture, LinearFilter, MeshToonMaterial, NearestFilter, RedFormat, type MeshToonMaterialParameters } from 'three'

/** Three-step cel ramp shared by every toon material, so the whole world shades with one voice. */
function makeRamp() {
  const tex = new DataTexture(new Uint8Array([150, 205, 255]), 3, 1, RedFormat)
  tex.minFilter = NearestFilter
  tex.magFilter = NearestFilter
  tex.generateMipmaps = false
  tex.needsUpdate = true
  return tex
}

export const toonRamp = makeRamp()

/**
 * The same three tones for the character, but melting into each other: folds, muscles and the
 * roundness of a face need more than two hard edges to read.
 */
function makeSoftRamp() {
  const n = 64
  const data = new Uint8Array(n)
  const ease = (a: number, b: number, v: number) => {
    const t = Math.min(1, Math.max(0, (v - a) / (b - a)))
    return t * t * (3 - 2 * t)
  }
  for (let i = 0; i < n; i++) {
    const v = i / (n - 1)
    data[i] = 132 + 63 * ease(0.26, 0.5, v) + 60 * ease(0.56, 0.86, v)
  }
  const tex = new DataTexture(data, n, 1, RedFormat)
  tex.minFilter = tex.magFilter = LinearFilter
  tex.needsUpdate = true
  return tex
}

export const softRamp = makeSoftRamp()

/** The character's cel material: soft tones, and edges that darken slightly as they turn away. */
export function softToon(params: MeshToonMaterialParameters) {
  const m = new MeshToonMaterial({ ...params, gradientMap: softRamp })
  m.onBeforeCompile = softEdges
  m.customProgramCacheKey = () => 'soft-toon'
  return m
}

export function softEdges(shader: { fragmentShader: string }) {
  shader.fragmentShader = shader.fragmentShader.replace(
    '#include <opaque_fragment>',
    'outgoingLight *= mix(0.8, 1.0, smoothstep(0.0, 0.62, abs(dot(normal, normalize(vViewPosition)))));\n#include <opaque_fragment>',
  )
}

/** True inside the character, whose parts use the soft tones; the world keeps the hard ones. */
export const SoftContext = createContext(false)

/**
 * Outline weights in CSS pixels. drei's Outlines measures thickness in drawing-buffer
 * pixels when `screenspace` is false, so Part/Block multiply by the device pixel ratio.
 * Constant pixel weight keeps the sticker look identical at every zoom level.
 */
export const OUTLINE = {
  body: 2.6,
  head: 2.6,
  small: 1.7,
  prop: 2.2,
} as const

export const INK = '#000000'

/**
 * Whether ink outlines render inside this subtree. The world turns prop outlines off on
 * low-power devices (each outline is an extra draw call); the character always keeps his.
 */
export const OutlineContext = createContext(true)
