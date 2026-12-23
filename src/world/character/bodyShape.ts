// His body and clothes: one mesh per outfit. Each garment, arm, hand and shoe is a closed shell
// lofted through measured rings, and every point follows one or more joints, so knees, elbows and
// waists bend as cloth and skin instead of as separate blocks. One mesh means the whole body
// costs two draw calls: itself and its ink outline.

import { BufferAttribute, BufferGeometry, Float32BufferAttribute, Uint8BufferAttribute, Vector3 } from 'three'
import { BALL_Z, FINGER, HIP, KNUCKLE, REST, SHOULDER, THUMB, boneIndex } from './rig'
import type { Outfit } from './outfits'

// ---------- texture atlas ----------

/** Atlas regions in units of a 1024 canvas: x, y (from the top), width, height. */
export const ATLAS = {
  torso: [0, 0, 640, 400],
  over: [0, 400, 640, 400],
  sleeve: [640, 0, 384, 330],
  pants: [640, 330, 384, 470],
  shoe: [0, 800, 512, 150],
} as const
export type Region = keyof typeof ATLAS
/** Plain colours along the bottom row. */
export const SWATCHES = ['skin', 'glove', 'sole', 'cuff', 'inner', 'trim'] as const
export type Swatch = (typeof SWATCHES)[number]

function atlasUv(region: Region, u: number, v: number): [number, number] {
  const [x, y, w, h] = ATLAS[region]
  // two texels in from the edge, so neighbouring regions never bleed in
  return [(x + 2 + u * (w - 4)) / 1024, 1 - (y + 2 + (1 - v) * (h - 4)) / 1024]
}
const swatchUv = (s: Swatch): [number, number] => [(SWATCHES.indexOf(s) * 64 + 32) / 1024, 1 - 992 / 1024]

// ---------- shells ----------

type Weights = [bone: number, weight: number][]
type Uv = (i: number, j: number, p: Vector3) => [number, number]

interface ShellOptions {
  weights: (p: Vector3) => Weights
  uv: Uv
  /** Outline weight, relative to the body's. */
  ink?: number | ((p: Vector3) => number)
  /** Close the first and last ring to a point (their middle, pushed out by this much along the axis). */
  caps?: [number | null, number | null]
  /** Adjust the finished normals (for halves that meet in the middle). */
  fixNormal?: (n: Vector3, p: Vector3) => void
  /** Points on a wall nobody can see; triangles made only of these are left out. */
  hidden?: (p: Vector3) => boolean
}

const clamp01 = (t: number) => Math.min(1, Math.max(0, t))
export const ease = (a: number, b: number, v: number) => {
  const t = clamp01((v - a) / (b - a))
  return t * t * (3 - 2 * t)
}

class Builder {
  pos: number[] = []
  nor: number[] = []
  uvs: number[] = []
  ink: number[] = []
  bones: number[] = []
  weights: number[] = []
  index: number[] = []

  /** A closed shell through `rings`, each a loop of the same number of points (not repeated at the end). */
  shell(rings: Vector3[][], o: ShellOptions) {
    const cols = rings[0].length
    const rows = rings.length
    const tris: [number, number, number][] = []
    const pts: Vector3[] = rings.flat()
    for (let i = 0; i < rows - 1; i++) {
      for (let j = 0; j < cols; j++) {
        const k = (j + 1) % cols
        const a = i * cols + j
        const b = i * cols + k
        tris.push([a, b, b + cols], [a, b + cols, a + cols])
      }
    }
    const caps = o.caps ?? [0, 0]
    const poles: number[] = []
    caps.forEach((push, end) => {
      if (push === null) return
      const row = end ? rows - 1 : 0
      const mid = new Vector3()
      rings[row].forEach((p) => mid.addScaledVector(p, 1 / cols))
      const next = new Vector3()
      rings[end ? rows - 2 : 1].forEach((p) => next.addScaledVector(p, 1 / cols))
      const axis = mid.clone().sub(next)
      if (axis.lengthSq() > 1e-12) mid.addScaledVector(axis.normalize(), push)
      const id = pts.push(mid) - 1
      poles.push(id)
      for (let j = 0; j < cols; j++) {
        const a = row * cols + j
        const b = row * cols + ((j + 1) % cols)
        tris.push(end ? [a, b, id] : [b, a, id])
      }
    })
    // Point the triangles outward, whichever way the rings were wound.
    let volume = 0
    const c = new Vector3()
    for (const [a, b, d] of tris) volume += pts[a].dot(c.crossVectors(pts[b], pts[d]))
    if (volume < 0) for (const t of tris) t.reverse()
    const normals = pts.map(() => new Vector3())
    const e1 = new Vector3()
    const e2 = new Vector3()
    for (const [a, b, d] of tris) {
      c.crossVectors(e1.subVectors(pts[b], pts[a]), e2.subVectors(pts[d], pts[a]))
      normals[a].add(c)
      normals[b].add(c)
      normals[d].add(c)
    }
    normals.forEach((n, i) => {
      if (n.lengthSq() < 1e-20) n.set(0, 1, 0)
      n.normalize()
      o.fixNormal?.(n, pts[i])
    })
    const base = this.pos.length / 3
    const add = (p: Vector3, n: Vector3, uv: [number, number]) => {
      this.pos.push(p.x, p.y, p.z)
      this.nor.push(n.x, n.y, n.z)
      this.uvs.push(uv[0], uv[1])
      this.ink.push(typeof o.ink === 'function' ? o.ink(p) : (o.ink ?? 1))
      const w = o.weights(p).filter((x) => x[1] > 0.001).slice(0, 4)
      const sum = w.reduce((s, x) => s + x[1], 0)
      for (let i = 0; i < 4; i++) {
        this.bones.push(w[i]?.[0] ?? 0)
        this.weights.push(w[i] ? w[i][1] / sum : 0)
      }
    }
    // Each ring repeats its first point at the end so the texture can wrap.
    for (let i = 0; i < rows; i++) {
      for (let j = 0; j <= cols; j++) {
        const id = i * cols + (j % cols)
        add(pts[id], normals[id], o.uv(i, j, pts[id]))
      }
    }
    poles.forEach((id) => {
      const row = id === poles[0] && caps[0] !== null ? 0 : rows - 1
      add(pts[id], normals[id], o.uv(row, cols / 2, pts[id]))
    })
    const at = (id: number, wrap: boolean) => {
      if (id >= rows * cols) return base + rows * (cols + 1) + (id - rows * cols)
      const i = Math.floor(id / cols)
      const j = id % cols
      return base + i * (cols + 1) + (wrap && j === 0 ? cols : j)
    }
    for (const t of tris) {
      if (o.hidden && t.every((id) => o.hidden?.(pts[id]))) continue
      const wrap = t.some((id) => id < rows * cols && id % cols === cols - 1)
      this.index.push(at(t[0], wrap), at(t[1], wrap), at(t[2], wrap))
    }
  }

  finish() {
    const g = new BufferGeometry()
    g.setAttribute('position', new Float32BufferAttribute(this.pos, 3))
    g.setAttribute('normal', new Float32BufferAttribute(this.nor, 3))
    g.setAttribute('uv', new Float32BufferAttribute(this.uvs, 2))
    g.setAttribute('ink', new Float32BufferAttribute(this.ink, 1))
    g.setAttribute('skinIndex', new Uint8BufferAttribute(this.bones, 4))
    g.setAttribute('skinWeight', new Float32BufferAttribute(this.weights, 4))
    g.setIndex(new BufferAttribute(new Uint16Array(this.index), 1))
    g.computeBoundingSphere()
    return g
  }
}

// ---------- detail ----------

/**
 * Whether the body being built is ever seen up close. Only the title screen's outfit is; in the
 * world he is a hand's height on screen, where rings with a third fewer points look the same.
 */
let close = true
const around = (near: number, far: number) => (close ? near : far)

// ---------- profiles ----------

/** Rows of numbers keyed by their first value, read back with smooth interpolation. */
function table(rows: number[][]) {
  return (k: number) => {
    let i = 0
    while (i < rows.length - 2 && k > rows[i + 1][0]) i++
    const p0 = rows[Math.max(0, i - 1)]
    const p1 = rows[i]
    const p2 = rows[i + 1]
    const p3 = rows[Math.min(rows.length - 1, i + 2)]
    const span = p2[0] - p1[0]
    const t = clamp01((k - p1[0]) / span)
    return p1.slice(1).map((v1, n) => {
      const v2 = p2[n + 1]
      const m1 = p2[0] === p0[0] ? 0 : ((v2 - p0[n + 1]) / (p2[0] - p0[0])) * span
      const m2 = p3[0] === p1[0] ? 0 : ((p3[n + 1] - v1) / (p3[0] - p1[0])) * span
      const t2 = t * t
      const t3 = t2 * t
      return (2 * t3 - 3 * t2 + 1) * v1 + (t3 - 2 * t2 + t) * m1 + (3 * t2 - 2 * t3) * v2 + (t3 - t2) * m2
    })
  }
}

const range = (a: number, b: number, n: number) => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n)
const spow = (v: number, e: number) => Math.sign(v) * Math.pow(Math.abs(v), e)

const B = boneIndex
const mix = (a: number, b: number, t: number): Weights => [[a, 1 - t], [b, t]]

/** The trunk bends at the waist; everything worn around it uses the same bend, so layers never cross. */
function trunkWeights(p: Vector3): Weights {
  if (p.y < 1.08) return mix(B.hips, B.spine, ease(0.95, 1.08, p.y))
  return mix(B.spine, B.torso, ease(1.08, 1.24, p.y))
}

/** Trunk outline by height: half-width, front, back. */
const TRUNK = table([
  [0.88, 0.178, 0.118, 0.122],
  [0.94, 0.177, 0.117, 0.122],
  [1.03, 0.169, 0.112, 0.108],
  [1.12, 0.178, 0.12, 0.107],
  [1.22, 0.197, 0.133, 0.118],
  [1.31, 0.211, 0.131, 0.129],
  [1.37, 0.216, 0.119, 0.128],
  [1.41, 0.216, 0.103, 0.12],
  [1.44, 0.196, 0.087, 0.108],
  [1.465, 0.146, 0.077, 0.096],
  [1.485, 0.092, 0.069, 0.085],
  [1.505, 0.08, 0.064, 0.078],
])

function trunkPoint(y: number, a: number, grow: number, fold: number) {
  const [w, zf, zb] = TRUNK(y)
  const e = 2 / 2.35
  const s = Math.sin(a)
  const c = Math.cos(a)
  // Cloth gathers a little above the hem and pulls from the armpits toward the chest.
  const gather = Math.exp(-(((y - 1.0) / 0.055) ** 2))
  const pull = Math.exp(-(((y - 1.3) / 0.06) ** 2)) * Math.max(0, Math.abs(s) - 0.35)
  const f = fold * (gather * Math.sin(y * 105 + Math.sin(a * 2 + 0.6) * 2.2) * (0.35 + 0.65 * Math.abs(s)) + pull * Math.sin(y * 85 - Math.abs(s) * 5) * 0.8)
  const g = grow + f
  // the neckline sits lower at the front
  const dip = 0.034 * Math.max(0, c) * ease(1.42, 1.5, y)
  return new Vector3((w + g) * spow(s, e), y - dip, (c > 0 ? zf + g : zb + g) * spow(c, e))
}

function trunk(b: Builder, o: Outfit, y0: number) {
  const loose = o.top.fit === 'loose'
  const grow = loose ? 0.012 : 0
  const fold = loose ? 0.0075 : 0.005
  const cols = around(32, 22)
  const ys = [y0 + 0.004, ...range(y0, 1.5, 30)]
  const rings = ys.map((y, i) =>
    Array.from({ length: cols }, (_, j) => {
      const rib = loose ? -0.014 * (1 - ease(y0 + 0.035, y0 + 0.06, y)) : 0.004 * (1 - ease(y0, y0 + 0.05, y))
      return trunkPoint(y, -Math.PI + (2 * Math.PI * j) / cols, grow * (1 - ease(1.36, 1.46, y)) + rib - (i === 0 ? 0.012 : 0), fold)
    }),
  )
  b.shell(rings, {
    weights: trunkWeights,
    uv: (i, j) => atlasUv('torso', j / cols, clamp01((ys[i] - 0.86) / (1.505 - 0.86))),
  })
  // The collar: a ribbed band standing around the neck, lower at the front.
  const band = [[0, 0.0], [0.011, 0.006], [0.012, 0.014], [0.004, 0.02], [-0.004, 0.012]]
  const col = Array.from({ length: 29 }, (_, i) => (2 * Math.PI * i) / 28)
  b.shell(
    band.concat([band[0]]).map(([out, up]) =>
      col.slice(0, 28).map((a) => {
        const dip = 0.034 * Math.max(0, Math.cos(a)) + 0.006
        const depth = Math.cos(a) > 0 ? 0.064 : 0.078
        return new Vector3((0.079 + out) * Math.sin(a), 1.5 + up - dip, (depth + out) * Math.cos(a))
      }),
    ),
    { weights: () => mix(B.torso, B.neck, 0.15), uv: () => swatchUv(o.top.rib ? 'cuff' : 'inner'), ink: 0.6, caps: [null, null] },
  )
}

/** A jacket, vest or overshirt: a second layer around the trunk, open down the front. */
function openLayer(b: Builder, o: Outfit) {
  const layer = o.top.layer
  if (!layer) return
  const cols = around(30, 20)
  const ys = range(layer.hem, layer.sleeves ? 1.475 : 1.45, 20)
  const n = ys.length
  const ring = (y: number, close: boolean) => {
    // The fronts hang apart at the hem and meet toward the collar.
    const gap = layer.gap * (1 + 0.35 * (1 - ease(layer.hem, 1.1, y))) + 0.35 * ease(1.36, 1.47, y)
    const at = (j: number, grow: number) => trunkPoint(y, gap + ((2 * Math.PI - 2 * gap) * j) / (cols - 1), grow, 0.006)
    const outer = Array.from({ length: cols }, (_, j) => at(j, close ? 0.014 : 0.02))
    const inner = Array.from({ length: cols }, (_, j) => at(cols - 1 - j, close ? 0.014 : 0.008))
    return outer.concat(inner)
  }
  const rings = [ring(ys[0] + 0.001, true), ...ys.map((y) => ring(y, false)), ring(ys[n - 1], true)]
  b.shell(rings, {
    weights: trunkWeights,
    caps: [null, null],
    uv: (i, j, p) => {
      const c = j % (2 * cols)
      if (c >= cols) return swatchUv('inner')
      return atlasUv('over', c / (cols - 1), clamp01((p.y - 0.8) / (1.48 - 0.8)))
      void i
    },
  })
}

function neck(b: Builder) {
  const ys = range(1.44, 1.66, 8)
  const cols = around(20, 12)
  b.shell(
    ys.map((y) =>
      Array.from({ length: cols }, (_, j) => {
        const a = (2 * Math.PI * j) / cols
        const r = 0.064 + 0.006 * (1 - ease(1.44, 1.51, y))
        return new Vector3(r * Math.sin(a), y, r * Math.cos(a) * 1.02 + 0.004)
      }),
    ),
    { weights: (p) => mix(B.torso, B.neck, ease(1.46, 1.54, p.y)), uv: () => swatchUv('skin'), ink: 0.7 },
  )
}

// ---------- arms ----------

function limbRing(cx: number, cy: number, cz: number, rx: number, rz: number, cols: number, start = -Math.PI) {
  return Array.from({ length: cols }, (_, j) => {
    const a = start + (2 * Math.PI * j) / cols
    return new Vector3(cx + rx * Math.sin(a), cy, cz + rz * Math.cos(a))
  })
}

function arm(b: Builder, s: 1 | -1, o: Outfit) {
  const n = s === 1 ? 'L' : 'R'
  const x = s * SHOULDER.x
  const upper = B[`upperArm${n}`]
  const fore = B[`foreArm${n}`]
  const hand = B[`hand${n}`]
  const weights = (p: Vector3): Weights => {
    const d = REST.shoulder - p.y
    const el = ease(0.225, 0.335, d)
    const wr = ease(0.49, 0.535, d)
    return [[upper, 1 - el], [fore, el * (1 - wr)], [hand, wr * el]]
  }
  const long = o.top.sleeve === 'long'
  const loose = o.top.fit === 'loose'
  // Sleeve radii by distance below the shoulder joint: across, and front to back.
  const k = loose ? 1.12 : 1
  const cut = long
    ? table([
        [-0.052, 0.012, 0.02],
        [-0.045, 0.03, 0.044],
        [-0.024, 0.052, 0.068],
        [0.025, 0.07, 0.083],
        [0.1, 0.069 * k, 0.073 * k],
        [0.2, 0.061 * k, 0.064 * k],
        [0.28, 0.059 * k, 0.062 * k],
        [0.38, 0.056 * k, 0.058 * k],
        [0.46, 0.05 * k, 0.054 * k],
        [0.485, 0.043, 0.048],
        [0.515, 0.042, 0.047],
      ])
    : table([
        [-0.052, 0.012, 0.02],
        [-0.045, 0.03, 0.044],
        [-0.024, 0.052, 0.068],
        [0.025, 0.07, 0.083],
        [0.1, 0.072, 0.08],
        [0.18, 0.075, 0.081],
      ])
  const end = long ? 0.515 : 0.18
  const cols = around(18, 12)
  const ds = [...range(-0.052, -0.024, 4), ...range(-0.015, end, long ? 32 : 11), end - 0.006]
  const rings = ds.map((d, i) => {
    const [rx, rz] = cut(d)
    const inset = i === ds.length - 1 ? 0.014 : 0
    const crease = long ? 0.0055 * Math.exp(-(((d - 0.28) / 0.07) ** 2)) + 0.0045 * Math.exp(-(((d - 0.44) / 0.04) ** 2)) : 0
    return limbRing(x, REST.shoulder - d, 0, rx - inset, rz - inset, cols).map((p, j) => {
      const a = -Math.PI + (2 * Math.PI * j) / cols
      const f = crease * Math.sin(d * 150 + Math.sin(a + 0.8) * 1.6)
      p.x += f * Math.sin(a)
      p.z += f * Math.cos(a)
      return p
    })
  })
  b.shell(rings, { weights, uv: (i, j) => atlasUv('sleeve', s > 0 ? j / cols : 1 - j / cols, 1 - clamp01((ds[i] + 0.075) / 0.6)) })

  const gloves = o.accessories.includes('gloves')
  if (!long) {
    const bare = table([
      [0.1, 0.05, 0.055],
      [0.17, 0.052, 0.057],
      [0.25, 0.046, 0.049],
      [0.29, 0.044, 0.047],
      [0.34, 0.048, 0.052],
      [0.42, 0.041, 0.046],
      [0.5, 0.031, 0.037],
      [0.54, 0.029, 0.037],
    ])
    const dd = range(0.1, 0.54, 18)
    b.shell(
      dd.map((d) => limbRing(x, REST.shoulder - d, 0.002, bare(d)[0], bare(d)[1], around(16, 11))),
      { weights, uv: () => swatchUv('skin'), ink: 0.9 },
    )
  } else {
    // the wrist inside the cuff
    b.shell(
      range(0.46, 0.545, 4).map((d) => limbRing(x, REST.shoulder - d, 0.002, 0.03, 0.037, around(14, 10))),
      { weights, uv: () => swatchUv(gloves ? 'glove' : 'skin'), ink: 0.7 },
    )
  }
  handShape(b, s, gloves ? 'glove' : 'skin')
}

/** A real hand: palm, four jointed fingers and a thumb. Hanging, the palm faces the thigh. */
function handShape(b: Builder, s: 1 | -1, swatch: Swatch) {
  const n = s === 1 ? 'L' : 'R'
  const cx = s * SHOULDER.x
  const y0 = REST.wrist
  const hand = B[`hand${n}`]
  const fingers = B[`fingers${n}`]
  const tips = B[`tips${n}`]
  const thumb = B[`thumb${n}`]
  const uv = () => swatchUv(swatch)
  const palmCols = around(18, 12)
  const thumbCols = around(10, 7)
  const fat = swatch === 'glove' ? 1.12 : 1
  // palm: thin across, broad front to back, fuller at the base of the thumb
  const palm = table([
    [-0.012, 0.027, 0.034, 0.002],
    [0.02, 0.029, 0.041, 0.004],
    [0.05, 0.027, 0.048, 0.002],
    [0.08, 0.023, 0.048, 0.0],
    [0.1, 0.016, 0.042, 0.0],
  ])
  b.shell(
    range(-0.012, 0.1, 9).map((d) => {
      const [rx, rz, cz] = palm(d)
      return Array.from({ length: palmCols }, (_, j) => {
        const a = (2 * Math.PI * j) / palmCols
        return new Vector3(cx + rx * fat * spow(Math.sin(a), 0.85), y0 - d, cz + rz * fat * spow(Math.cos(a), 0.8))
      })
    }),
    { weights: () => [[hand, 1]], uv, ink: 0.7, caps: [0, 0.004] },
  )
  const lengths = [0.08, 0.09, 0.084, 0.066]
  lengths.forEach((len, i) => {
    const z = 0.036 - i * 0.0245
    const r = (i === 3 ? 0.0118 : 0.0134) * fat
    const top = y0 - KNUCKLE + 0.012 - (i === 0 || i === 3 ? -0.004 : 0)
    const ds = [0, ...range(0.01, len, around(8, 5)), len + r * 0.6, len + r * 0.95]
    b.shell(
      ds.map((d, q) => {
        const rr = q === ds.length - 1 ? r * 0.35 : q === ds.length - 2 ? r * 0.78 : r * (1 - 0.14 * (d / len))
        return limbRing(cx, top - d, z * (1 - 0.06 * (d / len)), rr * 1.02, rr, around(9, 6))
      }),
      {
        weights: (p) => {
          const d = y0 - KNUCKLE - p.y
          const a = ease(-0.012, 0.012, d)
          const t = ease(FINGER - 0.012, FINGER + 0.012, d)
          return [[hand, 1 - a], [fingers, a * (1 - t)], [tips, a * t]]
        },
        uv,
        ink: 0.5,
        caps: [0, 0.002],
      },
    )
  })
  // thumb, set at the front edge and turned toward the palm
  const root = new Vector3(cx - s * THUMB.x, y0 + THUMB.y, THUMB.z)
  const dir = new Vector3(-s * 0.32, -0.78, 0.54).normalize()
  const side = new Vector3().crossVectors(dir, new Vector3(1, 0, 0)).normalize()
  const other = new Vector3().crossVectors(dir, side)
  const ds = [-0.016, 0, 0.02, 0.038, 0.054, 0.064, 0.07]
  const rs = [0.015, 0.0185, 0.0165, 0.0142, 0.0138, 0.0105, 0.005]
  b.shell(
    ds.map((d, i) =>
      Array.from({ length: thumbCols }, (_, j) => {
        const a = (2 * Math.PI * j) / thumbCols
        return root.clone().addScaledVector(dir, d).addScaledVector(side, rs[i] * fat * Math.cos(a)).addScaledVector(other, rs[i] * fat * Math.sin(a))
      }),
    ),
    { weights: (p) => mix(hand, thumb, ease(-0.008, 0.016, p.clone().sub(root).dot(dir))), uv, ink: 0.55, caps: [0, 0.002] },
  )
}

// ---------- legs ----------

/** Seat of the trousers by height: half-width, front, back. */
const SEAT = table([
  [0.78, 0.18, 0.1, 0.112],
  [0.855, 0.179, 0.105, 0.122],
  [0.9, 0.168, 0.1, 0.112],
  [0.96, 0.158, 0.096, 0.1],
  [1.03, 0.148, 0.092, 0.088],
])

/**
 * One trouser leg with its half of the seat. Above the crotch the ring is half of the pelvis,
 * closed down the middle; below it the ring rounds off into the leg. The two halves share their
 * middle seam, so the trousers read as one garment.
 */
function trouserLeg(b: Builder, s: 1 | -1, o: Outfit) {
  const n = s === 1 ? 'L' : 'R'
  const thigh = B[`thigh${n}`]
  const shin = B[`shin${n}`]
  const w = o.bottom.width ?? 1
  const leg = table([
    [0.055, 0.068 * w, 0.083 * w, 0.004],
    [0.1, 0.066 * w, 0.079 * w, 0.002],
    [0.2, 0.066 * w, 0.075 * w, -0.004],
    [0.35, 0.067 * w, 0.076 * w, -0.008],
    [0.5, 0.067 * w, 0.073 * w, 0.002],
    [0.6, 0.073, 0.081, 0.002],
    [0.72, 0.082, 0.095, -0.002],
    [0.8, 0.0865, 0.102, -0.004],
    [0.88, 0.088, 0.104, -0.006],
  ])
  const cols = around(26, 20)
  const shift = 0.3
  const over = 0.45
  const hem = o.bottom.hem ?? 0.076
  const ys = [hem + 0.012, ...range(hem, 1.02, 42)]
  const split = (y: number) => ease(0.79, 0.865, y)
  const rings = ys.map((y, i) => {
    const [rx, rz, cz] = leg(y)
    const [sw, sf, sb] = SEAT(y)
    const k = split(y)
    // Cloth stacks above the shoe and creases behind the knee and at the hip.
    const stack = (0.0065 * Math.exp(-(((y - 0.13) / 0.05) ** 2)) + 0.004 * Math.exp(-(((y - 0.5) / 0.05) ** 2))) * w
    const inset = i === 0 ? 0.02 : 0
    return Array.from({ length: cols }, (_, j) => {
      const u = (((j / cols - shift) % 1) + 1) % 1
      const outer = u < 0.5
      const t = outer ? u * 2 : (u - 0.5) * 2
      const a = outer ? -over + (Math.PI + 2 * over) * t : Math.PI + over + (Math.PI - 2 * over) * t
      const f = stack * Math.sin(y * 128 + Math.sin(a + 0.5) * 1.8) * (0.55 + 0.45 * Math.abs(Math.cos(a))) - inset
      const lx = HIP.x + (rx + f) * Math.sin(a)
      const lz = cz + (rz + f) * Math.cos(a)
      const d = Math.PI * t
      const px = outer ? sw * spow(Math.sin(d), 0.88) : 0
      const pz = outer ? (Math.cos(d) > 0 ? sf : sb) * spow(Math.cos(d), 0.88) : -sb + (sf + sb) * t
      return new Vector3(s * (lx + (px - lx) * k), y, lz + (pz - lz) * k)
    })
  })
  b.shell(rings, {
    weights: (p) => {
      // Near the middle seam the cloth stays with the pelvis, so the halves never part.
      const middle = split(p.y) * Math.exp(-((p.x / 0.045) ** 2))
      const h = (1 - ease(0.8, 0.95, p.y)) * (1 - 0.85 * middle)
      const kn = 1 - ease(REST.knee - 0.065, REST.knee + 0.065, p.y)
      const up = ease(0.95, 1.08, p.y)
      return [[B.hips, (1 - h) * (1 - up)], [B.spine, (1 - h) * up], [thigh, h * (1 - kn)], [shin, h * kn]]
    },
    uv: (i, j) => atlasUv('pants', j / cols, clamp01(ys[i] / 1.02)),
    // the halves close against each other: no wall between them, and no line down the seam
    hidden: (p) => split(p.y) > 0.9 && Math.abs(p.x) < 1e-3,
    ink: (p) => (split(p.y) > 0.5 && Math.abs(p.x) < 0.012 ? 0 : 1),
    fixNormal: (nrm, p) => {
      if (split(p.y) > 0.97 && Math.abs(p.x) < 1e-4 && Math.abs(nrm.z) > 0.2) {
        nrm.x = 0
        nrm.normalize()
      }
    },
  })
}

// ---------- shoes ----------

function shoe(b: Builder, s: 1 | -1, o: Outfit) {
  const n = s === 1 ? 'L' : 'R'
  const ankle = B[`ankle${n}`]
  const toe = B[`toe${n}`]
  const cx = s * HIP.x
  const boot = o.shoes.style === 'boot'
  const weights = (p: Vector3) => mix(ankle, toe, ease(BALL_Z - 0.03, BALL_Z + 0.03, p.z))
  // outline of the foot from heel to toe: half-width, how far it leans inward, height of the upper
  const shape = table([
    [-0.092, 0.049, 0, 0.07],
    [-0.082, 0.049, 0, 0.115],
    [-0.055, 0.049, 0, 0.14],
    [0, 0.05, 0, 0.142],
    [0.045, 0.053, 0.001, 0.112],
    [0.1, 0.061, 0.003, 0.084],
    [0.15, 0.058, 0.006, 0.071],
    [0.19, 0.056, 0.01, 0.06],
    [0.211, 0.055, 0.013, 0.046],
  ])
  // rounded off at the heel and the toe
  const plan = (z: number) => {
    const [w, lean, h] = shape(z)
    const end = z > 0.145 ? (z - 0.145) / 0.0675 : z < -0.052 ? (-0.052 - z) / 0.041 : 0
    return [w * Math.pow(Math.max(0, 1 - Math.pow(end, 2.3)), 1 / 2.3), lean, h]
  }
  const zs = [-0.0925, -0.091, -0.087, ...range(-0.08, 0.19, 14), 0.198, 0.205, 0.2095, 0.2118]
  const cols = around(20, 14)
  const soleCols = around(16, 12)
  const sole = boot ? 0.04 : 0.034
  b.shell(
    zs.map((z) => {
      const [w, lean, h] = plan(z)
      const c = cx - s * lean
      return Array.from({ length: cols }, (_, j) => {
        const a = -Math.PI + (2 * Math.PI * j) / cols
        const cy = sole + 0.006
        const up = Math.cos(a) > 0
        // squarer near the sole, rounder over the instep
        const wide = w * (up ? 1 : 0.98)
        return new Vector3(c + wide * spow(Math.sin(a), 0.8), cy + (up ? h - cy : 0.012) * spow(Math.cos(a), up ? 0.9 : 0.6), z)
      })
    }),
    { weights, uv: (i, j) => atlasUv('shoe', (zs[i] + 0.092) / 0.303, s > 0 ? j / cols : 1 - j / cols), ink: 0.85, caps: [0, 0] },
  )
  // sole: follows the same outline a little wider, with the toe lifting off the ground
  b.shell(
    zs.map((z, i) => {
      const [w, lean] = plan(z)
      const end = 0.0075
      const over = i < 3 ? -0.0065 : i > zs.length - 5 ? 0.0065 : 0
      const spring = 0.012 * ease(0.13, 0.215, z)
      const c = cx - s * lean
      return Array.from({ length: soleCols }, (_, j) => {
        const a = -Math.PI + (2 * Math.PI * j) / soleCols
        const y = sole / 2 + (sole / 2) * spow(Math.cos(a), 0.45) + spring
        return new Vector3(c + (w + end) * spow(Math.sin(a), 0.45), y, z + over)
      })
    }),
    { weights, uv: () => swatchUv('sole'), ink: 0.85, caps: [0, 0] },
  )
}

/** The hood resting on his shoulders behind the neck: a soft, folded roll. */
function hood(b: Builder) {
  const n = 34
  const rings = Array.from({ length: n + 1 }, (_, i) => {
    const a = -2.55 + (5.1 * i) / n
    const back = 0.5 - 0.5 * Math.cos(a - Math.PI)
    const behind = 1 - back
    const rear = 0.5 + 0.5 * Math.cos(a)
    const taper = Math.pow(Math.sin(Math.PI * clamp01((i + 0.6) / (n + 1.2))), 0.4)
    const thick = (0.026 + 0.03 * rear) * taper
    const tall = (0.026 + 0.034 * rear) * taper
    const r = 0.098 + 0.028 * rear
    const cx = r * Math.sin(a)
    const cz = -r * Math.cos(a) * (0.92 + 0.16 * rear)
    const cy = 1.462 + 0.022 * rear - 0.012 * behind
    return Array.from({ length: 14 }, (_, j) => {
      const t = (2 * Math.PI * j) / 14
      const fold = 1 + 0.12 * Math.sin(3 * t + a * 1.5) * rear
      const out = thick * Math.cos(t) * fold
      return new Vector3(cx + (cx / r) * out, cy + tall * Math.sin(t) * fold - rear * out * 0.55, cz + (cz / r) * out)
    })
  })
  b.shell(rings, { weights: () => [[B.torso, 1]], uv: () => swatchUv('trim'), caps: [0.004, 0.004] })
}

export function buildBody(o: Outfit) {
  close = o.id === 'classic'
  const b = new Builder()
  neck(b)
  trunk(b, o, o.top.hem ?? 0.885)
  openLayer(b, o)
  if (o.accessories.includes('hood')) hood(b)
  for (const s of [1, -1] as const) {
    arm(b, s, o)
    trouserLeg(b, s, o)
    shoe(b, s, o)
  }
  return b.finish()
}
