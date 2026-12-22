// The cloth: one small painted texture per outfit, drawn in the browser the first time the outfit
// is needed, so nothing is downloaded. Regions are laid out by ATLAS in bodyShape.ts.
//
// Around the trunk, x runs from the middle of the back past his right side, the front (0.5) and
// his left side. Around a trouser leg the outer seam is at 0.55 and the front crease near 0.36.

import { CanvasTexture, SRGBColorSpace } from 'three'
import { ATLAS, SWATCHES, type Region, type Swatch } from './bodyShape'
import { GLOVE, SKIN, type Outfit } from './outfits'

type Ctx = CanvasRenderingContext2D

/** Fine fibre noise, drawn over every fabric; made once. */
let fibre: HTMLCanvasElement | null = null
function fibreTile() {
  if (fibre) return fibre
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const g = c.getContext('2d') as Ctx
  const d = g.createImageData(128, 128)
  let seed = 7
  for (let i = 0; i < d.data.length; i += 4) {
    seed = (seed * 16807) % 2147483647
    const v = seed % 256
    d.data[i] = d.data[i + 1] = d.data[i + 2] = v > 128 ? 255 : 0
    d.data[i + 3] = Math.abs(v - 128) * 0.16
  }
  g.putImageData(d, 0, 0)
  fibre = c
  return c
}

/** Draw inside a region with 0..1 coordinates scaled to its size in pixels. */
function region(g: Ctx, id: Region, draw: (w: number, h: number) => void) {
  const [x, y, w, h] = ATLAS[id]
  g.save()
  g.beginPath()
  g.rect(x, y, w, h)
  g.clip()
  g.translate(x, y)
  draw(w, h)
  g.restore()
}

function fill(g: Ctx, w: number, h: number, color: string) {
  g.fillStyle = color
  g.fillRect(0, 0, w, h)
}

function fabric(g: Ctx, w: number, h: number, strength = 1) {
  g.save()
  g.globalAlpha = 0.55 * strength
  const p = g.createPattern(fibreTile(), 'repeat')
  if (p) {
    g.fillStyle = p
    g.fillRect(0, 0, w, h)
  }
  g.restore()
}

/** A soft dark or light patch. */
function blot(g: Ctx, x: number, y: number, rx: number, ry: number, color: string) {
  g.save()
  g.translate(x, y)
  g.scale(rx, ry)
  const r = g.createRadialGradient(0, 0, 0, 0, 0, 1)
  r.addColorStop(0, color)
  r.addColorStop(1, 'rgba(0,0,0,0)')
  // fade to the same colour, fully clear, so light patches never pick up a grey edge
  r.addColorStop(1, color.replace(/[\d.]+\)$/, '0)'))
  g.fillStyle = r
  g.fillRect(-1, -1, 2, 2)
  g.restore()
}

function line(g: Ctx, pts: [number, number][], color: string, width: number, dash: number[] = []) {
  g.save()
  g.strokeStyle = color
  g.lineWidth = width
  g.lineJoin = 'round'
  g.setLineDash(dash)
  g.beginPath()
  pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)))
  g.stroke()
  g.restore()
}

function ribs(g: Ctx, x: number, y: number, w: number, h: number, color: string) {
  g.save()
  g.fillStyle = color
  g.fillRect(x, y, w, h)
  g.fillStyle = 'rgba(0,0,0,0.16)'
  for (let i = x; i < x + w; i += 5) g.fillRect(i, y, 2, h)
  g.restore()
}

const SHADE = 'rgba(20,24,48,0.2)'
const SEAM = 'rgba(10,14,30,0.34)'

function paintTorso(g: Ctx, w: number, h: number, o: Outfit) {
  fill(g, w, h, o.top.color)
  fabric(g, w, h, o.top.fit === 'loose' ? 1.3 : 0.8)
  // shade under the arms, under the beard and where the hem folds
  for (const x of [0.25, 0.75]) blot(g, x * w, 0.36 * h, 0.1 * w, 0.4 * h, SHADE)
  blot(g, 0.5 * w, 0.02 * h, 0.13 * w, 0.17 * h, 'rgba(20,24,48,0.26)')
  if (o.top.rib) ribs(g, 0, h * 0.905, w, h * 0.1, o.top.cuff ?? o.top.color)
  else line(g, [[0, h * 0.945], [w, h * 0.945]], SEAM, 1.4, [4, 3])
  if (o.id === 'hoodie') {
    // pouch pocket
    const c = 0.5 * w
    g.fillStyle = 'rgba(0,0,0,0.16)'
    const pocket: [number, number][] = [[c - 62, h * 0.89], [c - 62, h * 0.76], [c - 38, h * 0.64], [c + 38, h * 0.64], [c + 62, h * 0.76], [c + 62, h * 0.89]]
    g.beginPath()
    pocket.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)))
    g.fill()
    line(g, pocket, 'rgba(0,0,0,0.5)', 2.4)
  }
  if (o.id === 'student') {
    // a varsity band across the chest
    g.fillStyle = '#ffd34d'
    g.fillRect(0, h * 0.4, w, 13)
    g.fillStyle = '#f5f1e6'
    g.fillRect(0, h * 0.4 + 17, w, 6)
  }
  if (o.id === 'trader') line(g, [[0.5 * w, 0], [0.5 * w, h]], SEAM, 1.6)
  if (o.id === 'paraglider') {
    line(g, [[0.5 * w, 0], [0.5 * w, h]], '#1f2a36', 5)
    g.fillStyle = '#1f2a36'
    g.fillRect(0, 0, w, h * 0.17)
    line(g, [[0, h * 0.18], [w, h * 0.18]], '#ffffff', 4)
    for (const x of [0.36, 0.64]) line(g, [[x * w - 16, h * 0.74], [x * w + 16, h * 0.68]], SEAM, 3)
  }
}

function paintOver(g: Ctx, w: number, h: number, o: Outfit) {
  const layer = o.top.layer
  if (!layer) return
  fill(g, w, h, layer.color)
  fabric(g, w, h)
  // this layer starts at the front opening, so his left side is at 0.25 and his right at 0.75
  for (const x of [0.25, 0.75]) blot(g, x * w, 0.4 * h, 0.09 * w, 0.4 * h, SHADE)
  for (const x of [0.012, 0.988]) line(g, [[x * w, 0], [x * w, h]], layer.trim ?? SEAM, layer.trim ? 8 : 2)
  if (o.id === 'warehouse') {
    const band = (y: number) => {
      g.fillStyle = '#dbe66a'
      g.fillRect(0, y * h - 5, w, 30)
      g.fillStyle = '#e9eef2'
      g.fillRect(0, y * h, w, 20)
      g.fillStyle = 'rgba(90,104,120,0.22)'
      for (let x = 0; x < w; x += 7) g.fillRect(x, y * h, 3, 20)
    }
    band(0.5)
    band(0.72)
    for (const x of [0.14, 0.86]) {
      g.fillStyle = '#e9eef2'
      g.fillRect(x * w - 9, 0, 18, h * 0.5)
    }
  }
  if (o.id === 'fintech') {
    for (const x of [0.12, 0.88]) {
      g.fillStyle = 'rgba(255,255,255,0.07)'
      g.fillRect(x * w - 27, h * 0.3, 54, 58)
      line(g, [[x * w - 27, h * 0.3], [x * w + 27, h * 0.3], [x * w + 27, h * 0.3 + 50], [x * w, h * 0.3 + 60], [x * w - 27, h * 0.3 + 50], [x * w - 27, h * 0.3]], 'rgba(5,14,28,0.6)', 2)
      line(g, [[x * w - 27, h * 0.3 + 15], [x * w + 27, h * 0.3 + 15]], 'rgba(5,14,28,0.6)', 2)
    }
    g.fillStyle = '#d7dee8'
    for (let y = 0.2; y < 0.95; y += 0.15) {
      g.beginPath()
      g.arc(0.024 * w, y * h, 3.4, 0, 7)
      g.fill()
    }
    line(g, [[0, h * 0.955], [w, h * 0.955]], 'rgba(150,180,215,0.35)', 1.4, [4, 3])
  }
  if (o.id === 'trader') {
    // a pocket flap on each side and the floor number across the back
    for (const x of [0.13, 0.87]) {
      g.fillStyle = 'rgba(0,30,16,0.2)'
      g.fillRect(x * w - 30, h * 0.72, 60, 16)
      line(g, [[x * w - 30, h * 0.72], [x * w + 30, h * 0.72]], 'rgba(0,40,22,0.6)', 2.4)
    }
    g.fillStyle = '#ffffff'
    g.font = '700 74px sans-serif'
    g.textAlign = 'center'
    g.fillText('021', 0.5 * w, h * 0.52)
  }
}

function paintSleeve(g: Ctx, w: number, h: number, o: Outfit) {
  const color = o.top.layer?.sleeves ? o.top.layer.color : o.top.color
  fill(g, w, h, color)
  fabric(g, w, h, 0.9)
  // the inside of the arm, against the body
  blot(g, 0.25 * w, 0.4 * h, 0.22 * w, 0.5 * h, SHADE)
  if (o.top.sleeve === 'short') {
    line(g, [[0, h * 0.395], [w, h * 0.395]], SEAM, 1.5, [4, 3])
    return
  }
  const cuff = o.top.cuff ?? color
  // at the elbow, softer cloth
  blot(g, 0.02 * w, 0.6 * h, 0.2 * w, 0.12 * h, 'rgba(255,255,255,0.08)')
  if (o.top.rib) ribs(g, 0, h * 0.915, w, h * 0.09, cuff)
  else {
    g.fillStyle = cuff
    g.fillRect(0, h * 0.925, w, h * 0.08)
    line(g, [[0, h * 0.925], [w, h * 0.925]], SEAM, 2)
  }
  if (o.id === 'paraglider') {
    g.fillStyle = '#1f2a36'
    g.fillRect(0.68 * w, 0, 0.14 * w, h * 0.92)
    g.fillStyle = '#ffffff'
    g.fillRect(0.665 * w, 0, 0.015 * w, h * 0.92)
  }
  if (o.id === 'student') {
    g.fillStyle = '#ffd34d'
    g.fillRect(0, h * 0.52, w, 11)
  }
}

function paintPants(g: Ctx, w: number, h: number, o: Outfit) {
  const { color, seam, cuff } = o.bottom
  const denim = o.bottom.cloth === 'denim'
  // v runs from the ground (bottom) to 1.02 (top)
  const y = (height: number) => h * (1 - height / 1.02)
  fill(g, w, h, color)
  if (denim) {
    g.save()
    for (let x = 0; x < w; x += 3) {
      g.fillStyle = x % 2 ? 'rgba(255,255,255,0.03)' : 'rgba(28,52,104,0.035)'
      g.fillRect(x, 0, 1.5, h)
    }
    g.restore()
  }
  fabric(g, w, h, denim ? 1.4 : 0.9)
  if (denim) {
    // worn lighter down the front of the thigh and at the knee
    blot(g, 0.36 * w, y(0.7), 0.17 * w, 0.27 * h, 'rgba(255,255,255,0.17)')
    blot(g, 0.36 * w, y(0.5), 0.15 * w, 0.1 * h, 'rgba(255,255,255,0.12)')
    for (let i = -2; i < 3; i++) line(g, [[0.27 * w, y(0.86 + i * 0.013) + i], [0.42 * w, y(0.852 + i * 0.016)]], 'rgba(255,255,255,0.13)', 2.4)
  }
  // inside of the legs
  blot(g, 0.02 * w, y(0.6), 0.16 * w, 0.42 * h, SHADE)
  blot(g, 0.98 * w, y(0.6), 0.16 * w, 0.42 * h, SHADE)
  const stitch = denim ? '#c98f4e' : 'rgba(255,255,255,0.22)'
  // outer seam
  line(g, [[0.55 * w, 0], [0.55 * w, h]], seam, 3)
  line(g, [[0.55 * w + 4, 0], [0.55 * w + 4, h]], stitch, 1.2, [5, 3])
  // front pocket, curving from the waist to the side seam
  g.save()
  g.strokeStyle = seam
  g.lineWidth = 3
  g.beginPath()
  g.moveTo(0.42 * w, y(0.99))
  g.quadraticCurveTo(0.44 * w, y(0.89), 0.55 * w, y(0.875))
  g.stroke()
  g.strokeStyle = stitch
  g.lineWidth = 1.2
  g.setLineDash([5, 3])
  g.beginPath()
  g.moveTo(0.405 * w, y(0.99))
  g.quadraticCurveTo(0.43 * w, y(0.88), 0.55 * w, y(0.863))
  g.stroke()
  g.restore()
  // back pocket
  const pocket: [number, number][] = [[0.63 * w, y(0.935)], [0.75 * w, y(0.935)], [0.75 * w, y(0.845)], [0.69 * w, y(0.822)], [0.63 * w, y(0.845)], [0.63 * w, y(0.935)]]
  line(g, pocket, seam, 2.4)
  if (denim) line(g, pocket.map(([a, c]) => [0.69 * w + (a - 0.69 * w) * 0.86, y(0.88) + (c - y(0.88)) * 0.86]), stitch, 1.1, [4, 3])
  if (o.bottom.cloth === 'cargo') {
    // thigh pocket on the outer seam
    g.fillStyle = 'rgba(0,0,0,0.1)'
    g.fillRect(0.45 * w, y(0.7), 0.2 * w, y(0.55) - y(0.7))
    line(g, [[0.45 * w, y(0.7)], [0.65 * w, y(0.7)], [0.65 * w, y(0.55)], [0.45 * w, y(0.55)], [0.45 * w, y(0.7)]], seam, 2.4)
    line(g, [[0.45 * w, y(0.665)], [0.65 * w, y(0.665)]], seam, 2.4)
  }
  if (o.bottom.cloth === 'dress') {
    line(g, [[0.36 * w, y(0.88)], [0.36 * w, h]], 'rgba(255,255,255,0.16)', 2)
    line(g, [[0.36 * w + 2, y(0.88)], [0.36 * w + 2, h]], 'rgba(0,0,0,0.24)', 2)
  }
  if (cuff) ribs(g, 0, y(0.12), w, h, cuff)
  else {
    line(g, [[0, y(0.1)], [w, y(0.1)]], stitch, 1.2, [5, 3])
    blot(g, 0.5 * w, y(0.03), 0.8 * w, 0.06 * h, SHADE)
  }
}

function paintShoe(g: Ctx, w: number, h: number, o: Outfit) {
  // x runs heel to toe; y runs around, with the laces in the middle and his outer side below
  const s = o.shoes
  fill(g, w, h, s.upper)
  fabric(g, w, h, 0.5)
  const z = (v: number) => ((v + 0.092) / 0.303) * w
  // heel counter and toe cap
  g.fillStyle = s.panel
  g.fillRect(0, 0, z(-0.045), h * 0.33)
  g.fillRect(0, h * 0.67, z(-0.045), h * 0.33)
  if (s.style !== 'dress') {
    g.beginPath()
    g.ellipse(w, h * 0.5, w - z(0.145), h * 0.6, 0, 0, 7)
    g.fill()
  }
  for (const y of [0.33, 0.67]) line(g, [[0, h * y], [z(-0.045), h * y], [z(-0.045), h * (y < 0.5 ? 0 : 1)]], SEAM, 1.6)
  // tongue and laces
  g.fillStyle = s.collar
  g.fillRect(z(-0.02), h * 0.43, z(0.11) - z(-0.02), h * 0.14)
  line(g, [[z(-0.02), h * 0.42], [z(0.11), h * 0.44], [z(0.11), h * 0.56], [z(-0.02), h * 0.58]], SEAM, 2)
  for (let i = 0; i < 5; i++) {
    const x = z(0.012 + i * 0.021)
    line(g, [[x, h * 0.4], [x + 6, h * 0.6]], s.lace, 4)
    line(g, [[x + 6, h * 0.4], [x, h * 0.6]], s.lace, 4)
  }
  if (s.style !== 'dress') {
    // two slanted bars on each side
    for (const y of [0.24, 0.76]) {
      const d = y < 0.5 ? 1 : -1
      for (const x of [0.018, 0.038]) line(g, [[z(x), h * (y - d * 0.075)], [z(x + 0.022), h * (y + d * 0.1)]], s.tab, 7)
    }
  }
  // against the sole
  blot(g, w / 2, 0, w * 0.6, h * 0.2, SHADE)
  blot(g, w / 2, h, w * 0.6, h * 0.2, SHADE)
}

export function paintBody(o: Outfit, size: number) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const g = canvas.getContext('2d') as Ctx
  g.scale(size / 1024, size / 1024)
  region(g, 'torso', (w, h) => paintTorso(g, w, h, o))
  region(g, 'over', (w, h) => paintOver(g, w, h, o))
  region(g, 'sleeve', (w, h) => paintSleeve(g, w, h, o))
  region(g, 'pants', (w, h) => paintPants(g, w, h, o))
  region(g, 'shoe', (w, h) => paintShoe(g, w, h, o))
  const colors: Record<Swatch, string> = {
    skin: SKIN,
    glove: GLOVE,
    sole: o.shoes.sole,
    cuff: o.top.cuff ?? o.top.color,
    inner: o.top.inner ?? o.top.color,
    trim: o.top.color,
  }
  SWATCHES.forEach((name, i) => {
    g.fillStyle = colors[name]
    g.fillRect(i * 64, 960, 64, 64)
  })
  const t = new CanvasTexture(canvas)
  t.colorSpace = SRGBColorSpace
  t.anisotropy = 4
  return t
}
