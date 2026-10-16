// A one-time look at the device, taken before the 3D world starts, so old phones and laptops
// begin at a resolution they can hold instead of stuttering until the governor catches up.
// No Three.js import: the DOM side reads it too.

export type Tier = 'low' | 'mid' | 'high'

export interface DeviceProfile {
  /** WebGL2 is available, so the 3D world can run. */
  webgl: boolean
  tier: Tier
  /** GPU name when the browser shares it (empty otherwise). */
  gpu: string
  coarse: boolean
}

/** GPUs that struggle with a full-screen toon scene: software renderers and old mobile/integrated parts. */
const SOFTWARE = /swiftshader|llvmpipe|softpipe|software|basic render|microsoft basic/i
const WEAK_GPU =
  /mali-(4\d\d|t\d+|g(31|51|52|57|68|71|72))|adreno \(tm\) ([1-5]\d\d|6[01]\d)|powervr (sgx|rogue g6)|intel.*(gma|hd graphics( [2-5]\d{2,3})?$|hd graphics (4|5|6)\d{2})|geforce (8|9|g[0-9]|gt 2|gt 3)/i

let cached: DeviceProfile | null = null

export function deviceProfile(): DeviceProfile {
  if (cached) return cached
  const coarse = typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches
  let webgl = false
  let gpu = ''
  try {
    // The 3D world needs WebGL2 (three.js dropped WebGL1); without it the plain resume shows.
    const canvas = document.createElement('canvas')
    const gl = canvas.getContext('webgl2')
    if (gl) {
      webgl = true
      const info = gl.getExtension('WEBGL_debug_renderer_info')
      gpu = info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : ''
      gl.getExtension('WEBGL_lose_context')?.loseContext()
    }
  } catch {
    webgl = false
  }
  const nav = navigator as Navigator & { deviceMemory?: number }
  const cores = nav.hardwareConcurrency || 4
  const memory = nav.deviceMemory ?? 8
  let tier: Tier = 'high'
  if (SOFTWARE.test(gpu) || WEAK_GPU.test(gpu) || cores <= 2 || memory <= 2) tier = 'low'
  else if (cores <= 4 || memory <= 4) tier = 'mid'
  cached = { webgl, tier, gpu, coarse }
  return cached
}
