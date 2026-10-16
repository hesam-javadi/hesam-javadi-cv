import { createContext } from 'react'
import { DataTexture, NearestFilter, RedFormat } from 'three'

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
