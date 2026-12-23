// The shape of Hesam's head, measured from his photos.
//
// Front-view numbers come straight from his passport photo: 1 px = 0.00259 units, so the top of
// his hair to the bottom of his beard is 0.78 units, with the skull centre on pixel row 183.
// Depth has no photo of its own, so it follows an adult head chart fitted to those widths and
// heights, then checked against his three-quarter photo.
//
// Every surface is a loft of horizontal sections. A section is two half superellipses that meet
// at its widest point: one in front (the face) and one behind (the back of the head). Each loft
// closes in a rounded cap at its top and bottom.
//
// Coordinates are relative to the skull centre (HEAD_C): x to his left, y up, z forward.

import { BufferGeometry, CatmullRomCurve3, Float32BufferAttribute, SphereGeometry, Vector3, type Color } from 'three'

export interface Section {
  /** Half-width at the widest point. */
  w: number
  /** z of the front, the widest point, and the back, on the centre line. */
  zf: number
  zw: number
  zb: number
  /** Squareness of the front and back halves (2 = ellipse, higher = boxier). */
  nf: number
  nb: number
}

/** One height of a loft: y, half-width, front z, widest-point z, back z, front and back squareness. */
type Station = readonly [y: number, w: number, zf: number, zw: number, zb: number, nf: number, nb: number]

/** Where a loft closes: the pole height and depth, and how full the cap is (lower = more pointed). */
interface Cap {
  y: number
  z: number
  /** Cap exponents for the width, the front edge and the back edge. */
  pw: number
  pf: number
  pb: number
}

interface LoftDef {
  stations: readonly Station[]
  bottom: Cap
  top: Cap
}

/** Monotone cubic interpolation (Fritsch-Carlson): smooth, and never overshoots its stations. */
function monotone(xs: readonly number[], ys: readonly number[]) {
  const n = xs.length
  const d: number[] = []
  for (let k = 0; k < n - 1; k++) d.push((ys[k + 1] - ys[k]) / (xs[k + 1] - xs[k]))
  const m: number[] = new Array(n)
  m[0] = d[0]
  m[n - 1] = d[n - 2]
  for (let k = 1; k < n - 1; k++) m[k] = d[k - 1] * d[k] <= 0 ? 0 : (d[k - 1] + d[k]) / 2
  for (let k = 0; k < n - 1; k++) {
    if (d[k] === 0) {
      m[k] = 0
      m[k + 1] = 0
      continue
    }
    const a = m[k] / d[k]
    const b = m[k + 1] / d[k]
    const s = a * a + b * b
    if (s > 9) {
      const t = 3 / Math.sqrt(s)
      m[k] = t * a * d[k]
      m[k + 1] = t * b * d[k]
    }
  }
  return (x: number) => {
    if (x <= xs[0]) return ys[0]
    if (x >= xs[n - 1]) return ys[n - 1]
    let k = 0
    while (x > xs[k + 1]) k++
    const h = xs[k + 1] - xs[k]
    const t = (x - xs[k]) / h
    const t2 = t * t
    const t3 = t2 * t
    return (2 * t3 - 3 * t2 + 1) * ys[k] + (t3 - 2 * t2 + t) * h * m[k] + (-2 * t3 + 3 * t2) * ys[k + 1] + (t3 - t2) * h * m[k + 1]
  }
}

/** Fraction of a cap's base size left at u (0 at the base, 1 at the pole). */
const capScale = (u: number, p: number) => Math.pow(Math.max(0, 1 - Math.pow(Math.min(Math.max(u, 0), 1), p)), 1 / p)

const signedPow = (v: number, e: number) => Math.sign(v) * Math.pow(Math.abs(v), e)

export class Loft {
  readonly bottom: Cap
  readonly top: Cap
  private readonly y0: number
  private readonly y1: number
  private readonly fields: ((y: number) => number)[]
  private readonly base0: Section
  private readonly base1: Section

  constructor(def: LoftDef) {
    const ys = def.stations.map((s) => s[0])
    this.fields = [1, 2, 3, 4, 5, 6].map((i) => monotone(ys, def.stations.map((s) => s[i])))
    this.bottom = def.bottom
    this.top = def.top
    this.y0 = ys[0]
    this.y1 = ys[ys.length - 1]
    this.base0 = this.station(this.y0, blank())
    this.base1 = this.station(this.y1, blank())
  }

  private station(y: number, out: Section) {
    const f = this.fields
    out.w = f[0](y)
    out.zf = f[1](y)
    out.zw = f[2](y)
    out.zb = f[3](y)
    out.nf = f[4](y)
    out.nb = f[5](y)
    return out
  }

  /** The section at height y. */
  section(y: number, out: Section = blank()): Section {
    if (y >= this.y0 && y <= this.y1) return this.station(y, out)
    const below = y < this.y0
    const cap = below ? this.bottom : this.top
    const base = below ? this.base0 : this.base1
    const y0 = below ? this.y0 : this.y1
    const u = (y - y0) / (cap.y - y0)
    const sw = capScale(u, cap.pw)
    out.w = base.w * sw
    out.zf = cap.z + (base.zf - cap.z) * capScale(u, cap.pf)
    out.zb = cap.z + (base.zb - cap.z) * capScale(u, cap.pb)
    out.zw = cap.z + (base.zw - cap.z) * sw
    out.nf = base.nf
    out.nb = base.nb
    return out
  }

  /**
   * The point at height y and angle a around the section (0 = front centre, ±π/2 = the widest
   * points, π = back centre), with the section's outward normal in the horizontal plane.
   */
  point(y: number, a: number, out: SurfacePoint = surfacePoint()) {
    const s = this.section(y, scratch)
    const sa = Math.sin(a)
    const ca = Math.cos(a)
    const front = ca >= 0
    const n = front ? s.nf : s.nb
    const depth = Math.max(front ? s.zf - s.zw : s.zw - s.zb, 1e-6)
    const e = 2 / n
    const x = s.w * signedPow(sa, e)
    const dz = (front ? 1 : -1) * depth * Math.pow(Math.abs(ca), e)
    out.x = x
    out.y = y
    out.z = s.zw + dz
    // gradient of |x/w|^n + |dz/depth|^n
    const w = Math.max(s.w, 1e-6)
    let gx = (signedPow(x / w, n - 1) / w) * 1
    let gz = signedPow(dz / depth, n - 1) / depth
    const len = Math.hypot(gx, gz) || 1
    gx /= len
    gz /= len
    out.nx = gx
    out.nz = gz
    return out
  }

  /** z of the front surface at (x, y), or null when x is outside the section. */
  frontZ(x: number, y: number) {
    const s = this.section(y, scratch)
    const r = Math.abs(x) / s.w
    if (r >= 1) return null
    return s.zw + (s.zf - s.zw) * Math.pow(1 - Math.pow(r, s.nf), 1 / s.nf)
  }

  /** Whether a point is inside the loft. */
  inside(x: number, y: number, z: number) {
    if (y <= this.bottom.y || y >= this.top.y) return false
    const s = this.section(y, scratch)
    const front = z >= s.zw
    const n = front ? s.nf : s.nb
    const depth = Math.max(front ? s.zf - s.zw : s.zw - s.zb, 1e-6)
    return Math.pow(Math.abs(x) / Math.max(s.w, 1e-6), n) + Math.pow(Math.abs(z - s.zw) / depth, n) < 1
  }

  /** Where a ray from `origin` (inside the loft) along unit `dir` leaves it. */
  exit(origin: Vector3, dir: Vector3, out = new Vector3()) {
    let lo = 0
    let hi = 1
    for (let i = 0; i < 30; i++) {
      const mid = (lo + hi) / 2
      out.copy(dir).multiplyScalar(mid).add(origin)
      if (this.inside(out.x, out.y, out.z)) lo = mid
      else hi = mid
    }
    return out.copy(dir).multiplyScalar(lo).add(origin)
  }

  /** Total height the loft spans, pole to pole. */
  get span() {
    return [this.bottom.y, this.top.y] as const
  }
}

export interface SurfacePoint {
  x: number
  y: number
  z: number
  nx: number
  nz: number
}

const blank = (): Section => ({ w: 0, zf: 0, zw: 0, zb: 0, nf: 2, nb: 2 })
const surfacePoint = (): SurfacePoint => ({ x: 0, y: 0, z: 0, nx: 0, nz: 1 })
const scratch = blank()

// ---------- the measured surfaces ----------

/**
 * Skin, with the beard's volume on the jaw (the beard itself is painted on). The front widths are
 * his face outline at each height: nearly parallel sides from the temples down to the mouth
 * (0.22), then a rounded jaw into a broad chin.
 */
export const HEAD = new Loft({
  stations: [
    [-0.31, 0.143, 0.245, 0.035, 0.0, 1.9, 1.5],
    [-0.276, 0.168, 0.253, 0.025, -0.035, 1.95, 1.6],
    [-0.238, 0.187, 0.252, 0.015, -0.075, 1.95, 1.7],
    [-0.21, 0.198, 0.262, 0.01, -0.12, 1.95, 1.8],
    [-0.183, 0.212, 0.268, 0.005, -0.162, 1.95, 1.85],
    [-0.15, 0.222, 0.278, 0.0, -0.205, 2.0, 1.9],
    [-0.116, 0.225, 0.275, -0.004, -0.24, 2.0, 2.0],
    [-0.07, 0.224, 0.265, -0.008, -0.27, 2.0, 2.0],
    [-0.02, 0.223, 0.262, -0.012, -0.288, 2.05, 2.0],
    [0.02, 0.221, 0.262, -0.016, -0.297, 2.05, 2.0],
    [0.055, 0.221, 0.272, -0.02, -0.302, 2.05, 2.0],
    [0.09, 0.222, 0.268, -0.025, -0.303, 2.0, 2.0],
    [0.14, 0.222, 0.258, -0.03, -0.3, 2.0, 2.0],
    [0.19, 0.216, 0.245, -0.033, -0.288, 2.0, 2.0],
  ],
  bottom: { y: -0.375, z: 0.16, pw: 1.5, pf: 1.8, pb: 1.4 },
  top: { y: 0.335, z: -0.04, pw: 2, pf: 2, pb: 2 },
})

/**
 * Outside of the hair. Its front outline is his: 0.25 wide at the temples, rising to a swept
 * top 0.405 above the skull centre, with a steep front over the hairline.
 */
export const HAIR = new Loft({
  stations: [
    [-0.2, 0.205, 0.1, -0.03, -0.165, 2, 2],
    [-0.14, 0.215, 0.15, -0.03, -0.215, 2, 2],
    [-0.08, 0.226, 0.2, -0.03, -0.275, 2, 2],
    [-0.02, 0.232, 0.24, -0.03, -0.302, 2, 2],
    [0.02, 0.233, 0.25, -0.03, -0.314, 2, 2],
    [0.086, 0.244, 0.258, -0.03, -0.325, 2.1, 2],
    [0.138, 0.249, 0.262, -0.03, -0.327, 2.1, 2],
    [0.19, 0.252, 0.258, -0.03, -0.324, 2.1, 2],
    [0.229, 0.251, 0.25, -0.025, -0.318, 2.15, 2],
    [0.25, 0.249, 0.254, -0.02, -0.313, 2.2, 2],
  ],
  bottom: { y: -0.26, z: -0.05, pw: 2, pf: 2, pb: 2 },
  top: { y: 0.392, z: 0.07, pw: 1.65, pf: 2.5, pb: 1.8 },
})

// ---------- relief ----------

interface Bump {
  x: number
  y: number
  sx: number
  sy: number
  amp: number
  mirror?: boolean
}

/** Small forms on the face: brow ridge, eye sockets, cheekbones, chin. */
const RELIEF: Bump[] = [
  { x: 0.1, y: 0.062, sx: 0.075, sy: 0.022, amp: 0.014, mirror: true },
  { x: 0, y: 0.055, sx: 0.03, sy: 0.025, amp: 0.006 },
  { x: 0.108, y: 0.006, sx: 0.045, sy: 0.026, amp: -0.012, mirror: true },
  { x: 0.155, y: -0.05, sx: 0.05, sy: 0.045, amp: 0.01, mirror: true },
  { x: 0, y: -0.3, sx: 0.07, sy: 0.05, amp: 0.01 },
  { x: 0.08, y: -0.19, sx: 0.02, sy: 0.02, amp: -0.005, mirror: true },
]

function relief(x: number, y: number, z: number) {
  if (z < 0.05) return 0
  let r = 0
  for (const b of RELIEF) {
    const dy = (y - b.y) / b.sy
    const g = (bx: number) => {
      const dx = (x - bx) / b.sx
      return Math.exp(-0.5 * (dx * dx + dy * dy))
    }
    r += b.amp * (b.mirror ? g(b.x) + g(-b.x) : g(b.x))
  }
  // fade in over the front of the head only
  const t = Math.min(1, (z - 0.05) / 0.1)
  return r * t * t * (3 - 2 * t)
}

const sp = surfacePoint()

/** A point on the face with its relief, for placing features on the skin. */
export function facePoint(x: number, y: number, lift = 0) {
  const z = HEAD.frontZ(x, y) ?? 0
  const s = HEAD.section(y)
  const a = Math.asin(Math.min(1, Math.pow(Math.abs(x) / s.w, s.nf / 2))) * Math.sign(x)
  HEAD.point(y, a, sp)
  const d = relief(sp.x, y, sp.z) + lift
  return new Vector3(sp.x + sp.nx * d, y, z + sp.nz * d)
}

// ---------- geometry ----------

/** Rows spaced evenly along the loft's outline, so the poles get as many rows as the sides. */
function rowHeights(loft: Loft, count: number) {
  const [y0, y1] = loft.span
  const steps = 1200
  const lengths = [0]
  let prev = loft.section(y0)
  for (let i = 1; i <= steps; i++) {
    const y = y0 + ((y1 - y0) * i) / steps
    const s = loft.section(y)
    const dw = s.w - prev.w
    const df = s.zf - prev.zf
    const db = s.zb - prev.zb
    lengths.push(lengths[i - 1] + Math.sqrt(((y1 - y0) / steps) ** 2 + dw * dw + (df * df + db * db) / 2))
    prev = s
  }
  const total = lengths[steps]
  const out: number[] = []
  let i = 0
  for (let r = 1; r < count; r++) {
    const target = (total * r) / count
    while (lengths[i + 1] < target) i++
    const t = (target - lengths[i]) / (lengths[i + 1] - lengths[i])
    out.push(y0 + ((y1 - y0) * (i + t)) / steps)
  }
  return out
}

function finish(positions: number[], indices: number[], side?: number[]) {
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(positions, 3))
  if (side) g.setAttribute('side', new Float32BufferAttribute(side, 1))
  g.setIndex(indices)
  g.computeVertexNormals()
  g.computeBoundingSphere()
  return g
}

/**
 * A closed mesh of a loft, with `bump` pushing each point out along its section normal.
 * Each vertex also carries how far around the loft it sits (`side`: 0 at the front centre,
 * 1 at the back).
 */
function loftGeometry(loft: Loft, rows: number, cols: number, bump?: (x: number, y: number, z: number) => number) {
  const ys = rowHeights(loft, rows)
  const positions: number[] = []
  const side: number[] = []
  const indices: number[] = []
  const [yb, yt] = loft.span
  positions.push(0, yb, loft.bottom.z)
  side.push(0)
  for (const y of ys) {
    for (let j = 0; j < cols; j++) {
      const a = -Math.PI + (2 * Math.PI * j) / cols
      loft.point(y, a, sp)
      const d = bump ? bump(sp.x, y, sp.z) : 0
      positions.push(sp.x + sp.nx * d, y, sp.z + sp.nz * d)
      side.push(Math.abs(a) / Math.PI)
    }
  }
  positions.push(0, yt, loft.top.z)
  side.push(1)
  const top = 1 + ys.length * cols
  const at = (r: number, j: number) => 1 + r * cols + (j % cols)
  for (let j = 0; j < cols; j++) indices.push(0, at(0, j + 1), at(0, j))
  for (let r = 0; r < ys.length - 1; r++) {
    for (let j = 0; j < cols; j++) {
      const a = at(r, j)
      const b = at(r, j + 1)
      const c = at(r + 1, j)
      const d = at(r + 1, j + 1)
      indices.push(a, b, d, a, d, c)
    }
  }
  const last = ys.length - 1
  for (let j = 0; j < cols; j++) indices.push(at(last, j), at(last, j + 1), top)
  return finish(positions, indices, side)
}

/**
 * The skin: the head loft with its relief; the face shader paints the beard by `side` and the
 * features by `paint`, which stays with the skin when its shape changes.
 */
export function headGeometry() {
  const g = loftGeometry(HEAD, 48, 48, relief)
  g.setAttribute('paint', g.attributes.position.clone())
  return g
}

/** The same head as a boy: the forehead and eyes stay, the jaw is shorter and softer, the cheeks round. */
export function childHeadGeometry() {
  const g = loftGeometry(HEAD, 48, 48, (x, y, z) => relief(x, y, z) * 0.45)
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i)
    const low = smooth(Math.min(1, Math.max(0, (-0.19 - y) / 0.16)))
    const cheek = Math.exp(-(((y + 0.13) / 0.07) ** 2))
    const jaw = Math.exp(-(((y + 0.27) / 0.07) ** 2))
    p.setX(i, p.getX(i) * (1 + 0.09 * cheek + 0.06 * jaw) * (1 - 0.06 * low))
    p.setZ(i, p.getZ(i) - (p.getZ(i) > 0 ? 0.022 * low : 0))
    if (y < -0.06) p.setY(i, -0.06 + (y + 0.06) * 0.72)
  }
  g.computeVertexNormals()
  return g
}

/**
 * His nose: long and straight from between the brows, a defined tip, and nostril wings that
 * flare to 0.096 across, all one smooth form so it reads as a single drawn shape. Its back
 * half sits inside the face.
 */
const NOSE = new Loft({
  stations: [
    [-0.1, 0.047, 0.318, 0.286, 0.24, 2.3, 2],
    [-0.088, 0.046, 0.336, 0.285, 0.238, 2.2, 2],
    [-0.075, 0.032, 0.344, 0.28, 0.234, 2.0, 2],
    [-0.062, 0.027, 0.338, 0.27, 0.23, 1.8, 2],
    [-0.04, 0.022, 0.32, 0.255, 0.225, 1.7, 2],
    [-0.01, 0.019, 0.298, 0.25, 0.22, 1.7, 2],
    [0.02, 0.017, 0.278, 0.245, 0.22, 1.7, 2],
    [0.045, 0.016, 0.262, 0.24, 0.22, 1.7, 2],
  ],
  bottom: { y: -0.113, z: 0.29, pw: 1.3, pf: 1.6, pb: 2 },
  top: { y: 0.06, z: 0.235, pw: 2, pf: 2, pb: 2 },
})

export const noseGeometry = () => loftGeometry(NOSE, 32, 28)

/**
 * Where the hair starts, by angle around the head (degrees; 0 = front, 180 = back): a rounded
 * hairline across the forehead, temples cut back, short over the ears, and the nape.
 */
const HAIRLINE: readonly [number, number][] = [
  [0, 0.229],
  [20, 0.225],
  [35, 0.213],
  [48, 0.196],
  [58, 0.186],
  [64, 0.168],
  [68, 0.13],
  [71, 0.08],
  [75, 0.045],
  [85, 0.034],
  [96, 0.03],
  [108, 0.008],
  [122, -0.09],
  [145, -0.16],
  [180, -0.2],
]
const hairline = monotone(
  HAIRLINE.map((p) => p[0]),
  HAIRLINE.map((p) => p[1]),
)

/** His hair parts high on his left and sweeps across low on his right. */
const hairlineAt = (a: number) => {
  const deg = (Math.abs(a) * 180) / Math.PI
  const front = Math.max(0, 1 - deg / 60)
  return hairline(deg) + Math.sign(a) * 0.012 * front * Math.sin(Math.min(deg, 60) * (Math.PI / 60))
}

/**
 * The hair: a closed shell from the skull out to the hair surface, starting at the hairline.
 * Thick at the front edge, it thins toward its edges over the ears and at the nape, like a fade.
 * `flat` keeps only a close crop, for under a helmet or cap; `young` is a boy's: less of it on top,
 * and falling lower over his forehead.
 */
export function hairGeometry(flat = false, top?: Color, sides?: Color, young = false, rows = 22, cols = 66) {
  const crop = 0.012
  const positions: number[] = []
  const indices: number[] = []
  // vertex colours: the combed top, and the short sides and back where the skin shows through
  const colors: number[] = []
  const tint = (w: number) => {
    if (top && sides) colors.push(top.r + (sides.r - top.r) * w, top.g + (sides.g - top.g) * w, top.b + (sides.b - top.b) * w)
  }
  const inner = surfacePoint()
  const outer = surfacePoint()
  const skin = surfacePoint()
  const out = (x: number, y: number, z: number) => positions.push(x, y, z) / 3 - 1
  const outerIds: number[][] = []
  const innerIds: number[][] = []
  for (let j = 0; j < cols; j++) {
    const a = -Math.PI + (2 * Math.PI * j) / cols
    const deg = (Math.abs(a) * 180) / Math.PI
    const yb = hairlineAt(a) - (young ? 0.07 * smooth(Math.min(1, Math.max(0, (62 - deg) / 30))) : 0)
    // the front edge stays full; the sides and back thin out toward the edge
    const fade = Math.min(1, Math.max(0, (deg - 50) / 30))
    const oc: number[] = []
    const ic: number[] = []
    for (let r = 0; r < rows; r++) {
      const t = r / rows
      const yi = yb + t * (HEAD.top.y - yb)
      const yo = yb + t * (HAIR.top.y - yb)
      HEAD.point(yi, a, inner)
      HAIR.point(flat ? yi : yo, a, outer)
      if (flat) {
        outer.x = inner.x + inner.nx * crop
        outer.z = inner.z + inner.nz * crop
      }
      const k = flat ? 1 : (young ? 0.78 : 1) * (1 - fade * (1 - smooth(Math.min(1, t / 0.3))))
      let ox = inner.x + (outer.x - inner.x) * k
      const oy = Math.max(yi, flat ? yi : yi + (yo - yi) * k)
      let oz = inner.z + (outer.z - inner.z) * k
      // always at least a little proud of the skull at its own height
      if (oy < HEAD.top.y) {
        HEAD.point(oy, a, skin)
        const proud = (ox - skin.x) * skin.nx + (oz - skin.z) * skin.nz
        const min = 0.006
        if (proud < min) {
          ox += skin.nx * (min - proud)
          oz += skin.nz * (min - proud)
        }
      }
      oc.push(out(ox, oy, oz))
      tint(flat ? 1 : smooth(Math.min(1, Math.max(0, (deg - 58) / 14))) * (1 - smooth(Math.min(1, Math.max(0, (t - 0.3) / 0.12)))))
      ic.push(out(inner.x - inner.nx * 0.004, yi, inner.z - inner.nz * 0.004))
      tint(0)
    }
    outerIds.push(oc)
    innerIds.push(ic)
  }
  const outerTop = flat ? out(0, HEAD.top.y + crop, HEAD.top.z) : out(0, HEAD.top.y + (HAIR.top.y - HEAD.top.y) * (young ? 0.78 : 1), HAIR.top.z)
  tint(flat ? 1 : 0)
  const innerTop = out(0, HEAD.top.y - 0.004, HEAD.top.z)
  tint(0)
  for (let j = 0; j < cols; j++) {
    const k = (j + 1) % cols
    for (let r = 0; r < rows - 1; r++) {
      const a = outerIds[j][r]
      const b = outerIds[k][r]
      const c = outerIds[j][r + 1]
      const d = outerIds[k][r + 1]
      indices.push(a, b, d, a, d, c)
      const ai = innerIds[j][r]
      const bi = innerIds[k][r]
      const ci = innerIds[j][r + 1]
      const di = innerIds[k][r + 1]
      indices.push(ai, di, bi, ai, ci, di)
    }
    indices.push(outerIds[j][rows - 1], outerIds[k][rows - 1], outerTop)
    indices.push(innerIds[j][rows - 1], innerTop, innerIds[k][rows - 1])
    // the edge between them, where the hair meets the skin
    const o0 = outerIds[j][0]
    const o1 = outerIds[k][0]
    const i0 = innerIds[j][0]
    const i1 = innerIds[k][0]
    indices.push(i0, o1, o0, i0, i1, o1)
  }
  const g = finish(positions, indices)
  if (colors.length) g.setAttribute('color', new Float32BufferAttribute(colors, 3))
  return g
}

const smooth = (t: number) => t * t * (3 - 2 * t)

/**
 * A solid patch lying on the face, like the moustache: between a top and a bottom edge across
 * x, raised `thickness(u, v)` off the skin, with u running across and v from bottom to top.
 */
export function facePatchGeometry(
  x0: number,
  x1: number,
  top: (x: number) => number,
  bottom: (x: number) => number,
  thickness: (u: number, v: number) => number,
  cols = 40,
  rows = 10,
) {
  const positions: number[] = []
  const indices: number[] = []
  const outerIds: number[][] = []
  const innerIds: number[][] = []
  for (let i = 0; i <= cols; i++) {
    const u = i / cols
    const x = x0 + (x1 - x0) * u
    const oc: number[] = []
    const ic: number[] = []
    for (let r = 0; r <= rows; r++) {
      const v = r / rows
      const y = bottom(x) + (top(x) - bottom(x)) * v
      const p = facePoint(x, y)
      const n = facePoint(x, y, 0.01).sub(p).normalize()
      const h = thickness(u, v)
      oc.push(positions.push(p.x + n.x * h, p.y + n.y * h, p.z + n.z * h) / 3 - 1)
      ic.push(positions.push(p.x - n.x * 0.004, p.y - n.y * 0.004, p.z - n.z * 0.004) / 3 - 1)
    }
    outerIds.push(oc)
    innerIds.push(ic)
  }
  for (let i = 0; i < cols; i++) {
    for (let r = 0; r < rows; r++) {
      const a = outerIds[i][r]
      const b = outerIds[i + 1][r]
      const c = outerIds[i][r + 1]
      const d = outerIds[i + 1][r + 1]
      indices.push(a, b, d, a, d, c)
      const ai = innerIds[i][r]
      const bi = innerIds[i + 1][r]
      const ci = innerIds[i][r + 1]
      const di = innerIds[i + 1][r + 1]
      indices.push(ai, di, bi, ai, ci, di)
    }
  }
  // close the four edges
  const rim = (o0: number, o1: number, i0: number, i1: number) => indices.push(i0, o1, o0, i0, i1, o1)
  for (let i = 0; i < cols; i++) {
    rim(outerIds[i][0], outerIds[i + 1][0], innerIds[i][0], innerIds[i + 1][0])
    rim(outerIds[i + 1][rows], outerIds[i][rows], innerIds[i + 1][rows], innerIds[i][rows])
  }
  for (let r = 0; r < rows; r++) {
    rim(outerIds[0][r + 1], outerIds[0][r], innerIds[0][r + 1], innerIds[0][r])
    rim(outerIds[cols][r], outerIds[cols][r + 1], innerIds[cols][r], innerIds[cols][r + 1])
  }
  return finish(positions, indices)
}

/**
 * A tube along a curve whose elliptical section changes along its length: `rx(t)` across, `ry(t)`
 * along `up`. Both ends are capped. For the nose bridge and the hair locks.
 */
export function sweepGeometry(
  points: Vector3[],
  rx: (t: number) => number,
  ry: (t: number) => number,
  up: Vector3 | ((t: number) => Vector3),
  segments = 24,
  radial = 12,
) {
  const curve = new CatmullRomCurve3(points, false, 'centripetal')
  const positions: number[] = []
  const indices: number[] = []
  const tangent = new Vector3()
  const across = new Vector3()
  const normal = new Vector3()
  const ring: number[][] = []
  for (let i = 0; i <= segments; i++) {
    const t = i / segments
    const c = curve.getPointAt(t)
    curve.getTangentAt(t, tangent)
    across.crossVectors(tangent, typeof up === 'function' ? up(t) : up).normalize()
    normal.crossVectors(across, tangent).normalize()
    const ids: number[] = []
    for (let k = 0; k < radial; k++) {
      const th = (2 * Math.PI * k) / radial
      const px = Math.cos(th) * rx(t)
      const py = Math.sin(th) * ry(t)
      ids.push(
        positions.push(c.x + across.x * px + normal.x * py, c.y + across.y * px + normal.y * py, c.z + across.z * px + normal.z * py) / 3 -
          1,
      )
    }
    ring.push(ids)
  }
  for (let i = 0; i < segments; i++) {
    for (let k = 0; k < radial; k++) {
      const a = ring[i][k]
      const b = ring[i][(k + 1) % radial]
      const c = ring[i + 1][k]
      const d = ring[i + 1][(k + 1) % radial]
      indices.push(a, c, d, a, d, b)
    }
  }
  const start = curve.getPointAt(0)
  const end = curve.getPointAt(1)
  const s = positions.push(start.x, start.y, start.z) / 3 - 1
  const e = positions.push(end.x, end.y, end.z) / 3 - 1
  for (let k = 0; k < radial; k++) {
    indices.push(s, ring[0][k], ring[0][(k + 1) % radial])
    indices.push(e, ring[segments][(k + 1) % radial], ring[segments][k])
  }
  return finish(positions, indices)
}

/** A closed tube around an ellipse in the xy plane: a glasses rim. */
export function ellipseRingGeometry(rx: number, ry: number, tube: number, segments = 48, radial = 8) {
  const pts: Vector3[] = []
  for (let i = 0; i < segments; i++) {
    const a = (2 * Math.PI * i) / segments
    pts.push(new Vector3(Math.cos(a) * rx, Math.sin(a) * ry, 0))
  }
  const curve = new CatmullRomCurve3(pts, true)
  const positions: number[] = []
  const indices: number[] = []
  const tangent = new Vector3()
  const outward = new Vector3()
  const z = new Vector3(0, 0, 1)
  for (let i = 0; i < segments; i++) {
    const t = i / segments
    const c = curve.getPointAt(t)
    curve.getTangentAt(t, tangent)
    outward.crossVectors(tangent, z).normalize()
    for (let k = 0; k < radial; k++) {
      const th = (2 * Math.PI * k) / radial
      positions.push(
        c.x + outward.x * Math.cos(th) * tube,
        c.y + outward.y * Math.cos(th) * tube,
        c.z + Math.sin(th) * tube,
      )
    }
  }
  for (let i = 0; i < segments; i++) {
    for (let k = 0; k < radial; k++) {
      const a = i * radial + k
      const b = i * radial + ((k + 1) % radial)
      const c = ((i + 1) % segments) * radial + k
      const d = ((i + 1) % segments) * radial + ((k + 1) % radial)
      indices.push(a, d, b, a, c, d)
    }
  }
  return finish(positions, indices)
}

/** An ear: a thin oval plate, fuller at the top and narrowing to the lobe. */
export function earGeometry() {
  const g = new SphereGeometry(1, 20, 16)
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i)
    const taper = 0.84 + 0.16 * y
    p.setXYZ(i, p.getX(i) * 0.021 * taper, y * 0.088, p.getZ(i) * 0.05 * taper)
  }
  g.deleteAttribute('uv')
  g.computeVertexNormals()
  return g
}

/** Rays for the hair locks start here, inside the cranium. */
const HAIR_ORIGIN = new Vector3(0, 0.1, -0.03)

/**
 * One swept lock of hair lying on the hair surface: a tapered ribbon through points given as
 * [angle around from the front, angle up from level] (degrees), from root to tip.
 */
export function lockGeometry(path: readonly (readonly [number, number])[], width: number, thickness: number, lift = 0) {
  const points: Vector3[] = []
  const normals: Vector3[] = []
  path.forEach(([az, el], i) => {
    const a = (az * Math.PI) / 180
    const e = (el * Math.PI) / 180
    const dir = new Vector3(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)).normalize()
    // the root grows out of the hair rather than sitting on its edge
    const rise = i === 0 ? -thickness * 1.2 : lift
    points.push(HAIR.exit(HAIR_ORIGIN, dir).addScaledVector(dir, rise))
    normals.push(dir)
  })
  const n = normals.length - 1
  const up = (t: number) => {
    const f = t * n
    const i = Math.min(n - 1, Math.floor(f))
    return normals[i].clone().lerp(normals[i + 1], f - i).normalize()
  }
  // broad at the root, thinning to a point at the tip
  const w = (t: number) => width * (t < 0.08 ? 0.75 + 0.25 * smooth(t / 0.08) : Math.pow(1 - smooth((t - 0.08) / 0.92), 0.7) * 0.97 + 0.03)
  const h = (t: number) => thickness * (t < 0.08 ? 0.7 + 0.3 * smooth(t / 0.08) : Math.pow(1 - smooth((t - 0.08) / 0.92), 0.8) * 0.92 + 0.08)
  return sweepGeometry(points, w, h, up, 28, 10)
}
