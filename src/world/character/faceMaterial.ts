// His face is painted onto the skin rather than built from parts: the beard and its cheek line,
// the lips, the eyes and the brows are drawn by the skin's own shader in head coordinates. Their
// edges stay crisp at any distance, the beard follows the jaw exactly, and the eyes blink and look
// around inside their lids. The animator still drives the same named groups (eyeL/R, pupilL/R,
// browL/R); the head copies their state into the shader just before it draws.

import { Color, MeshToonMaterial, Vector4 } from 'three'
import { BEARD, BEARD_SOFT, BROW, SKIN } from './outfits'
import { softEdges, softRamp } from './toon'
import { BROW_X, BROW_Y_REL, EYE_X, EYE_Y_REL } from './face'

const GLSL = /* glsl */ `
varying vec3 vHead;
varying float vSide;
uniform vec3 uBeard;
uniform vec3 uBeardSoft;
uniform vec3 uLip;
uniform vec3 uBrow;
uniform vec3 uWhite;
uniform vec3 uIris;
uniform vec3 uPupil;
uniform vec3 uLash;
uniform vec4 uEyeL;
uniform vec4 uEyeR;
uniform vec4 uBrowL;
uniform vec4 uBrowR;

vec3 gEyeColor;
float gEyeMask;

// Coverage of a signed distance (positive inside), antialiased over about one pixel. The pixel
// width is capped: where a distance jumps between neighbouring pixels, an uncapped width would
// smear half coverage across shapes that are nowhere near.
float cover(float d) {
  float w = clamp(fwidth(d), 1e-5, 0.02);
  return clamp(d / w + 0.5, 0.0, 1.0);
}

float ellipse(vec2 p, vec2 c, vec2 r) {
  vec2 q = (p - c) / r;
  return (1.0 - length(q)) * min(r.x, r.y);
}

// Upper edge of the beard by angle around the head (degrees, 0 = front), measured off his photo:
// under the lower lip, along the jaw from the mouth corners (low on the cheek, steepening toward
// the ear), the sideburn strip in front of the ear, then down behind the jaw.
float cheekLine(float d) {
  if (d < 29.0) return -0.203;
  if (d < 43.0) return mix(-0.205, -0.198, (d - 29.0) / 14.0);
  if (d < 47.0) return mix(-0.198, -0.186, (d - 43.0) / 4.0);
  if (d < 54.0) return mix(-0.186, -0.17, (d - 47.0) / 7.0);
  if (d < 60.0) return mix(-0.17, -0.148, (d - 54.0) / 6.0);
  if (d < 68.0) return mix(-0.148, -0.12, (d - 60.0) / 8.0);
  if (d < 76.0) return mix(-0.12, -0.1, (d - 68.0) / 8.0);
  if (d < 80.0) return mix(-0.1, -0.075, (d - 76.0) / 4.0);
  if (d < 81.5) return mix(-0.075, 0.1, (d - 80.0) / 1.5);
  if (d < 88.0) return 0.1;
  if (d < 91.0) return mix(0.1, -0.17, (d - 88.0) / 3.0);
  if (d < 118.0) return mix(-0.17, -0.25, (d - 91.0) / 27.0);
  return mix(-0.25, -0.45, clamp((d - 118.0) / 8.0, 0.0, 1.0));
}

// One eye, s = 1 for his left (+x), -1 for his right. st: x = how open, yz = pupil offset.
// Returns its colour and coverage.
vec4 eye(vec2 p, float s, vec4 st) {
  // st.w: how big his eyes are (a child's are bigger)
  vec2 q = vec2((p.x - s * ${EYE_X.toFixed(4)}) * s, p.y - ${EYE_Y_REL.toFixed(4)}) / st.w;
  const float HW = 0.046;
  float r = clamp(q.x / HW, -1.0, 1.0);
  float base = max(1.0 - r * r, 0.0);
  // heavy upper lid: it covers the top of the iris, as in his photos
  float tilt = 0.1 * q.x;
  float up = 0.0148 * pow(base, 0.7) * (1.0 - 0.18 * r) * st.x + tilt;
  float lo = -0.0128 * pow(base, 0.9) * st.x + tilt;
  float inside = min(min(up - q.y, q.y - lo), HW - abs(q.x));
  float white = cover(inside);
  vec2 ic = vec2(-0.003 + s * st.y, st.z);
  float dI = length(q - ic);
  float iris = cover(0.0178 - dI) * white;
  float pupil = cover(0.0078 - dI) * white;
  float glint = cover(0.0034 - length(q - ic - vec2(-0.0058 * s, 0.0058))) * white;
  // heavy upper lash line, thickest past the middle; a fine lower line on the outer half
  float lt = (0.0064 + 0.0024 * r) * pow(base, 0.35) + 0.0014;
  float lash = cover(min(min(q.y - up + 0.0016, up + lt - q.y), HW + 0.004 - abs(q.x)));
  float low = cover(min(min(lo - q.y + 0.0013, q.y - lo + 0.0013), HW - abs(q.x))) * smoothstep(-0.6, 0.1, r);
  vec3 c = mix(uWhite, uIris, iris);
  c = mix(c, uPupil, pupil);
  c = mix(c, vec3(1.0), glint);
  float line = max(lash, low * 0.85);
  return vec4(mix(c, uLash, line), max(white, line));
}

// One brow, raised and tilted by the animator: thick and nearly straight, a blunt head by the
// nose, the top arching a little past the middle and a short tail.
float brow(vec2 p, float s, vec4 st) {
  vec2 d = p - vec2(s * ${BROW_X.toFixed(4)}, ${BROW_Y_REL.toFixed(4)} + st.x);
  float ca = cos(st.y);
  float sa = sin(st.y);
  vec2 q = vec2(ca * d.x + sa * d.y, -sa * d.x + ca * d.y);
  q.x *= s;
  float cy = 0.002 - 1.36 * (q.x - 0.012) * (q.x - 0.012) - 0.008 * smoothstep(0.04, 0.075, q.x);
  float th = 0.018 - 0.0075 * (1.0 - smoothstep(-0.067, -0.025, q.x));
  th *= st.z;
  th *= max(1.0 - 0.6 * smoothstep(0.02, 0.07, q.x) - 0.4 * smoothstep(0.06, 0.075, q.x), 0.0);
  // rounded corners at the head; past the tail the distance stays negative, so nothing is drawn
  float e = clamp((q.y - cy) / max(th, 1e-3), -1.0, 1.0);
  float ends = min(q.x + 0.066 - 0.005 * e * e, 0.075 - q.x);
  return cover(min(th - abs(q.y - cy), ends));
}

void paintFace(inout vec3 col) {
  vec3 p = vHead;
  float front = step(0.1, p.z);
  float deg = vSide * 180.0;

  // beard (it fades in as he grows up): below the cheek line, all the way round to behind the jaw; sparser (lighter) in a band
  // along its top edge on the cheeks, densest around the mouth, along the jaw and at the chin
  float edge = cheekLine(deg) - p.y;
  float beard = cover(edge);
  float soft = cover(0.042 - edge) * smoothstep(26.0, 34.0, deg);
  col = mix(col, mix(uBeard, uBeardSoft, soft), beard * uBrowL.w);

  // lips: a thin upper lip under the moustache and a fuller lower lip
  float upper = ellipse(p.xy, vec2(0.0, -0.176), vec2(0.056, 0.0085));
  float lower = ellipse(p.xy, vec2(0.0, -0.192), vec2(0.058, 0.0125));
  float lips = cover(max(upper, lower)) * front;
  col = mix(col, uLip, lips);

  // brows
  float b = max(brow(p.xy, 1.0, uBrowL), brow(p.xy, -1.0, uBrowR)) * front;
  col = mix(col, uBrow, b);

  // eyes are drawn unlit, like line work
  vec4 l = eye(p.xy, 1.0, uEyeL);
  vec4 r = eye(p.xy, -1.0, uEyeR);
  gEyeColor = l.a > r.a ? l.rgb : r.rgb;
  gEyeMask = max(l.a, r.a) * front;
}
`

export interface FaceState {
  /** x: how open (1 = open), y/z: pupil offset, w: size. */
  eyeL: Vector4
  eyeR: Vector4
  /** x: raise, y: tilt, z: thickness; his left one also carries w: how far his beard has grown in. */
  browL: Vector4
  browR: Vector4
}

/** A skin material with his face painted on, one per head so each can blink on its own. */
export function createFaceMaterial(lip: string) {
  const state: FaceState = {
    eyeL: new Vector4(1, 0, 0, 1),
    eyeR: new Vector4(1, 0, 0, 1),
    browL: new Vector4(0, 0, 1, 1),
    browR: new Vector4(0, 0, 1, 0),
  }
  const uniforms = {
    uBeard: { value: new Color(BEARD) },
    uBeardSoft: { value: new Color(BEARD_SOFT) },
    uLip: { value: new Color(lip) },
    uBrow: { value: new Color(BROW) },
    uWhite: { value: new Color('#f7f3ee') },
    uIris: { value: new Color('#3d2416') },
    uPupil: { value: new Color('#1a0f0a') },
    uLash: { value: new Color('#161010') },
    uEyeL: { value: state.eyeL },
    uEyeR: { value: state.eyeR },
    uBrowL: { value: state.browL },
    uBrowR: { value: state.browR },
  }
  const material = new MeshToonMaterial({ color: SKIN, gradientMap: softRamp })
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms)
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float side;\nattribute vec3 paint;\nvarying vec3 vHead;\nvarying float vSide;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvHead = paint;\nvSide = side;')
    softEdges(shader)
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${GLSL}`)
      .replace('#include <color_fragment>', '#include <color_fragment>\npaintFace(diffuseColor.rgb);')
      .replace('#include <opaque_fragment>', 'outgoingLight = mix(outgoingLight, gEyeColor, gEyeMask);\n#include <opaque_fragment>')
  }
  material.customProgramCacheKey = () => 'hesam-face'
  return { material, state }
}
