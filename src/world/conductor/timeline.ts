// The journey ledger. Every zone, transition, path, camera framing and outfit is
// declared here as data, and everything else (3D world, DOM panels, HUD) resolves
// the current story position against it. Lengths are in story units ("screens"); the
// conductor turns them into time at a fixed walking speed.

export type ZoneId =
  | 'hero'
  | 'about'
  | 'pasargad'
  | 'parbaz'
  | 'kasbotech'
  | 'rahkar'
  | 'skills'
  | 'education'
  | 'contact'

export type TransitionId =
  | 'stretchFall'
  | 'cardSwipe'
  | 'receiptWing'
  | 'glideDrape'
  | 'marketCrash'
  | 'craneHatch'
  | 'monitorPrint'
  | 'paperPlane'

export type OutfitId = 'classic' | 'fintech' | 'paraglider' | 'trader' | 'warehouse' | 'hoodie' | 'student'

/** A point on a zone's walking path, in zone-local units. `jump` is the arc height used to reach it. */
export interface PathNode {
  x: number
  y: number
  jump?: number
  /** Reach this node by gliding (straight descent under a wing) instead of walking or jumping. */
  glide?: boolean
  /** Reach this node by riding a thermal: a slow climb under the wing that settles onto it. */
  climb?: boolean
  /** Horizontal speed (world units per second) on the way to this node; walking speed by default. */
  pace?: number
}

export interface CameraFraming {
  /** World height visible at the character's depth. Character is ~2.1 units tall. */
  view: number
  /** Where the focus point sits on screen, in NDC (-1..1). */
  ndcX: number
  ndcY: number
  /** How far ahead (world units) the camera leads in the walking direction. */
  lookAhead: number
  fov: number
  /** Small downward tilt in radians, gives the platformer its slightly elevated feel. */
  tilt: number
  /** The focus goes no further right than this x, in the area's own units. */
  holdAt?: number
  /** Portrait screens (panel docked at the bottom): zoom factor on `view` and focus height. */
  portrait?: { zoom?: number; ndcY?: number }
}

export interface ZoneSpec {
  id: ZoneId
  label: string
  hud: string
  year?: string
  outfit: OutfitId
  origin: [number, number]
  path: PathNode[]
  length: number
  /** Local progress window around the panel: its arrival sound plays at either edge. */
  panel: [number, number]
  camera: CameraFraming
  /** Background gradient, top to bottom. */
  sky: [string, string]
  /** Optional pose used whenever he is airborne in this zone (e.g. paraglider pilot). */
  airPose?: 'glide'
  /** Show a paraglider wing above him while airborne in this zone. */
  wing?: boolean
  /** Scene light level, 1 by default; the engine room is darker. */
  light?: number
  /** Pose he strikes when standing still at the end of the zone. */
  restPose?: 'celebrate'
}

export interface TransitionSpec {
  id: TransitionId
  from: ZoneId
  to: ZoneId
  length: number
}

// The world plays in the lower part of the screen; panels sit in the open sky above.
/** Local x of the skills zone's "?" blocks. */
export const SKILL_BLOCKS = [4, 8, 12, 16, 20]

const gameCamera: CameraFraming = { view: 5.6, ndcX: 0.12, ndcY: -0.42, lookAhead: 0.5, fov: 30, tilt: 0.06 }

export const zones: Record<ZoneId, ZoneSpec> = {
  hero: {
    id: 'hero',
    label: 'Hesam Javadi',
    hud: 'Start',
    outfit: 'classic',
    origin: [0, 16],
    path: [{ x: 0, y: 0 }],
    length: 0.12,
    panel: [0, 1],
    camera: { view: 3.6, ndcX: 0.42, ndcY: -0.05, lookAhead: 0, fov: 30, tilt: 0 },
    sky: ['#f7f8fa', '#eef3fa'],
  },
  about: {
    id: 'about',
    label: 'About me',
    hud: 'About',
    year: '2026',
    outfit: 'classic',
    origin: [0, 0],
    path: [
      { x: 0, y: 0 },
      { x: 4.6, y: 0 },
      { x: 6.2, y: 0.9, jump: 0.7 },
      { x: 8.4, y: 0.9 },
      { x: 10, y: 0, jump: 0.6 },
      { x: 14, y: 0 },
    ],
    length: 2.6,
    panel: [0.08, 0.92],
    camera: { ...gameCamera, ndcX: 0.3 },
    sky: ['#f7f8fa', '#e4edf8'],
  },
  pasargad: {
    id: 'pasargad',
    label: 'Pasargad Electronic Payment',
    hud: 'Pasargad',
    year: '2026',
    outfit: 'fintech',
    origin: [24, 0],
    path: [
      { x: 0, y: 0 },
      { x: 2, y: 0 },
      // Slower while the shop can be changed.
      { x: 5.2, y: 0, pace: 2.1 },
      // Onto the three keys, one per merchant check.
      { x: 6.6, y: 0.99, jump: 0.6 },
      { x: 10.6, y: 0.99 },
      { x: 11.8, y: 0, jump: 0.45 },
      { x: 12.2, y: 0 },
      // Slower past Shaparak: the first try, the retry and the approval need time to be seen.
      { x: 14.8, y: 0, pace: 1.5 },
      { x: 16.2, y: 0 },
      // Onto the shop's raised pavement.
      { x: 17.7, y: 0.5, jump: 0.55 },
      { x: 22.2, y: 0.5 },
      // And past the counter, so the first payment can be seen, then the Pay button caught.
      { x: 22.55, y: 0.5, pace: 1.2 },
      { x: 23.9, y: 0.5, pace: 0.9 },
      { x: 25.1, y: 0, jump: 0.35 },
      { x: 26, y: 0 },
    ],
    length: 3.4,
    panel: [0.06, 0.94],
    // Portrait: a little further back and lower, so the signs clear the top buttons.
    camera: { ...gameCamera, ndcX: -0.2, portrait: { zoom: 1.6, ndcY: 0.2 } },
    sky: ['#a9cdea', '#ffe6cc'],
  },
  parbaz: {
    id: 'parbaz',
    label: 'Bonyan Pishtazan Parbaz',
    hud: 'Parbaz',
    year: '2024',
    outfit: 'paraglider',
    origin: [62, 7],
    path: [
      { x: 0, y: 0 },
      { x: 6, y: -0.4 },
      // Flying is slow: thermals lift him at about a third of his walking speed, and the
      // final glide drifts down at under half of it.
      { x: 8, y: 1.6, climb: true, pace: 0.9 },
      { x: 11, y: 1.6 },
      { x: 13, y: 3.2, climb: true, pace: 0.9 },
      { x: 15, y: 3.2 },
      { x: 19.4, y: 0.6, glide: true, pace: 2.2 },
      { x: 22.5, y: 0.32 },
    ],
    airPose: 'glide',
    wing: true,
    length: 2.94,
    panel: [0.06, 0.94],
    camera: { ...gameCamera, ndcX: 0.45 },
    sky: ['#cfe7fb', '#f3f8fd'],
  },
  kasbotech: {
    id: 'kasbotech',
    label: 'Kasbotech',
    hud: 'Kasbotech',
    year: '2023',
    outfit: 'trader',
    origin: [98.5, 0],
    path: [
      { x: 0, y: 0.8 },
      { x: 3, y: 0.8 },
      { x: 4.4, y: 1.6, jump: 0.6 },
      { x: 6.4, y: 1.6 },
      { x: 7.8, y: 0.6, jump: 0.5 },
      { x: 10, y: 0.6 },
      { x: 11.4, y: 2.0, jump: 0.7 },
      { x: 13.6, y: 2.0 },
      { x: 15, y: 1.2, jump: 0.5 },
      { x: 17.4, y: 1.2 },
      { x: 18.8, y: 2.4, jump: 0.7 },
      { x: 21.6, y: 2.4 },
      { x: 23, y: 1.0, jump: 0.5 },
      { x: 26, y: 1.0 },
    ],
    length: 3.4,
    panel: [0.06, 0.94],
    camera: { ...gameCamera, ndcX: -0.2 },
    sky: ['#eef1f5', '#e2e7ee'],
  },
  rahkar: {
    id: 'rahkar',
    label: 'Rahkar Mofid Pardaz',
    hud: 'Rahkar',
    year: '2021',
    outfit: 'warehouse',
    origin: [132.5, -14],
    path: [
      { x: 0, y: 0 },
      { x: 5.6, y: 0 },
      { x: 7, y: 1.2, jump: 0.7 },
      { x: 10, y: 1.2 },
      { x: 11.4, y: 0, jump: 0.5 },
      { x: 15, y: 0 },
      { x: 16.4, y: 1.0, jump: 0.7 },
      { x: 19.2, y: 1.0 },
      { x: 20.6, y: 0, jump: 0.5 },
      { x: 24, y: 0 },
    ],
    length: 3.2,
    panel: [0.06, 0.94],
    camera: { ...gameCamera, ndcX: 0.45 },
    sky: ['#f6efe4', '#efe3d0'],
  },
  skills: {
    id: 'skills',
    label: 'Skills',
    hud: 'Skills',
    outfit: 'hoodie',
    origin: [164.5, -30],
    // A hop under each "?" block (one per skill category).
    path: [
      { x: 0, y: 0 },
      ...SKILL_BLOCKS.flatMap((bx) => [
        { x: bx - 0.65, y: 0 },
        { x: bx + 0.65, y: 0, jump: 0.62 },
      ]),
      { x: 26, y: 0 },
    ],
    light: 0.55,
    length: 3.4,
    panel: [0.04, 0.96],
    // Portrait: pull back and sit him low so the "?" blocks above clear the HUD.
    camera: { ...gameCamera, ndcX: -0.2, portrait: { zoom: 1.7, ndcY: 0.22 } },
    sky: ['#121826', '#1b2333'],
  },
  education: {
    id: 'education',
    label: 'Education',
    hud: 'Education',
    year: '2019',
    outfit: 'student',
    origin: [200.5, -30],
    path: [
      { x: 0, y: 0 },
      { x: 4.4, y: 0 },
      { x: 5.6, y: 0.7, jump: 0.5 },
      { x: 6.8, y: 1.4, jump: 0.5 },
      { x: 8, y: 2.1, jump: 0.5 },
      { x: 11, y: 2.1 },
      { x: 12.6, y: 0, jump: 0.5 },
      { x: 17.6, y: 0 },
    ],
    length: 2.24,
    panel: [0.06, 0.94],
    camera: { ...gameCamera, ndcX: -0.2 },
    sky: ['#fbfbf7', '#eef0f6'],
  },
  contact: {
    id: 'contact',
    label: 'Contact',
    hud: 'Contact',
    outfit: 'classic',
    origin: [254.1, 12],
    path: [
      { x: 0, y: 0 },
      { x: 9.3, y: 0 },
    ],
    length: 2.05,
    panel: [0.12, 1],
    // Portrait: the closing card is taller than the other panels, so he stands a little higher.
    // The view stops by the flag while he takes his last steps, so the card never slides over it.
    camera: { ...gameCamera, view: 5.0, holdAt: 8.7, ndcX: 0.45, portrait: { ndcY: 0.4 } },
    sky: ['#ffcfa8', '#f6a6b2'],
    restPose: 'celebrate',
  },
}

export const transitions: TransitionSpec[] = [
  { id: 'stretchFall', from: 'hero', to: 'about', length: 2.3 },
  { id: 'cardSwipe', from: 'about', to: 'pasargad', length: 1.5 },
  // The two flights get more time than the other scene changes, so the wing floats instead of darting.
  { id: 'receiptWing', from: 'pasargad', to: 'parbaz', length: 3.2 },
  { id: 'glideDrape', from: 'parbaz', to: 'kasbotech', length: 3.4 },
  { id: 'marketCrash', from: 'kasbotech', to: 'rahkar', length: 1.5 },
  { id: 'craneHatch', from: 'rahkar', to: 'skills', length: 1.5 },
  { id: 'monitorPrint', from: 'skills', to: 'education', length: 1.5 },
  { id: 'paperPlane', from: 'education', to: 'contact', length: 1.8 },
]

export const zoneOrder: ZoneId[] = ['hero', 'about', 'pasargad', 'parbaz', 'kasbotech', 'rahkar', 'skills', 'education', 'contact']

export type Segment =
  | { kind: 'zone'; index: number; zone: ZoneSpec; start: number; end: number }
  | { kind: 'transition'; index: number; transition: TransitionSpec; start: number; end: number }

/** Local progress of the hero transition where the stretch ends and the snap-and-fall begins. */
export const STRETCH_END = 0.55

function buildSegments(): Segment[] {
  const list: Segment[] = []
  let cursor = 0
  zoneOrder.forEach((id, i) => {
    const zone = zones[id]
    list.push({ kind: 'zone', index: list.length, zone, start: cursor, end: cursor + zone.length })
    cursor += zone.length
    const next = zoneOrder[i + 1]
    if (!next) return
    const transition = transitions.find((t) => t.from === id && t.to === next)
    if (!transition) throw new Error(`Missing transition ${id} -> ${next}`)
    list.push({ kind: 'transition', index: list.length, transition, start: cursor, end: cursor + transition.length })
    cursor += transition.length
  })
  return list
}

export const segments = buildSegments()
export const totalLength = segments[segments.length - 1].end

export interface Resolved {
  segment: Segment
  /** 0..1 progress within the segment. */
  local: number
}

export function resolve(u: number): Resolved {
  const clamped = Math.min(Math.max(u, 0), totalLength)
  for (const segment of segments) {
    if (clamped <= segment.end) {
      const span = Math.max(1e-6, segment.end - segment.start)
      return { segment, local: Math.min(Math.max((clamped - segment.start) / span, 0), 1) }
    }
  }
  const last = segments[segments.length - 1]
  return { segment: last, local: 1 }
}

export function zoneSegment(id: ZoneId) {
  return segments.find((s) => s.kind === 'zone' && s.zone.id === id) as Extract<Segment, { kind: 'zone' }>
}

/** Local progress through the last area where the finish flag stands. */
export const FINISH = 0.82

/** Areas where the usual landing spot is taken: a coin beside him, or the middle of a hop. */
const LANDING: Partial<Record<ZoneId, number>> = {
  about: 0.06,
  kasbotech: 0.1,
  skills: 0.1,
  education: 0.08,
  // The last stop is about arriving: he lands by the finish flag.
  contact: FINISH + 0.03,
}

/**
 * Where the opening and the section links land: a little way into each zone.
 */
export const checkpoints = zoneOrder.map((id) => {
  const seg = zoneSegment(id)
  if (id === 'hero') return 0
  return seg.start + (LANDING[id] ?? 0.16) * (seg.end - seg.start)
})

/** The zone the reader is "in" for HUD purposes; a transition counts as its destination once past halfway. */
export function activeZoneAt(u: number): ZoneId {
  const { segment, local } = resolve(u)
  if (segment.kind === 'zone') return segment.zone.id
  return local < 0.5 ? segment.transition.from : segment.transition.to
}

// ---------- path sampling ----------

export interface PathSample {
  x: number
  y: number
  /** 0..1 inside a jump arc, -1 when walking on the ground. */
  arc: number
  /** Which leg of the path he is airborne on (jump, climb or glide), -1 on the ground. */
  air: number
  /** 0..1 inside a glide segment, -1 otherwise. */
  glide: number
  /** Arc progress of the landing used for squash, 0 when not landing. */
  landing: number
  /** Height of the surface under him, for the contact shadow. */
  ground: number
  /** Height the camera frames. It eases across jumps instead of stepping, so a drop to a lower
   *  platform never leaves him hanging off the bottom edge of the screen. */
  frame: number
}

export function zoneWidth(zone: ZoneSpec) {
  return zone.path[zone.path.length - 1].x
}

/** Sample the zone path at local progress p (0..1). Returns world coordinates. */
export function samplePath(zone: ZoneSpec, p: number): PathSample {
  const path = zone.path
  const [ox, oy] = zone.origin
  const width = zoneWidth(zone)
  const x = Math.min(Math.max(p, 0), 1) * width
  if (path.length === 1) {
    const y = oy + path[0].y
    return { x: ox + x, y, arc: -1, air: -1, glide: -1, landing: 0, ground: y, frame: y }
  }
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1]
    const b = path[i]
    if (x <= b.x || i === path.length - 1) {
      const s = Math.min(Math.max((x - a.x) / Math.max(1e-6, b.x - a.x), 0), 1)
      if (b.jump) {
        const lift = b.jump + Math.max(0, b.y - a.y)
        const y = a.y + (b.y - a.y) * s + 4 * lift * s * (1 - s)
        const landing = s > 0.88 ? (s - 0.88) / 0.12 : 0
        const frame = oy + a.y + (b.y - a.y) * s * s * (3 - 2 * s)
        return { x: ox + x, y: oy + y, arc: s, air: i, glide: -1, landing, ground: oy + Math.max(a.y, b.y), frame }
      }
      if (b.climb) {
        // Rising in a thermal: an eased climb to a little above the cloud, then settling onto it.
        const over = 0.45
        const rise = Math.min(s / 0.72, 1)
        const settle = s > 0.72 ? (s - 0.72) / 0.28 : 0
        const e = rise * rise * (3 - 2 * rise)
        const y = a.y + (b.y + over - a.y) * e - over * settle * settle * (3 - 2 * settle)
        const landing = s > 0.92 ? (s - 0.92) / 0.08 : 0
        const frame = oy + a.y + (b.y - a.y) * e
        return { x: ox + x, y: oy + y, arc: s, air: i, glide: -1, landing, ground: oy + Math.max(a.y, b.y), frame }
      }
      if (b.glide) {
        // Gentle S-curve descent, flaring just before touchdown.
        const e = s < 0.85 ? s * 0.92 : 0.782 + (s - 0.85) / 0.15 * 0.218
        const y = a.y + (b.y - a.y) * e
        const landing = s > 0.94 ? (s - 0.94) / 0.06 : 0
        return { x: ox + x, y: oy + y, arc: -1, air: i, glide: s, landing, ground: oy + b.y, frame: oy + y }
      }
      // Just landed: a short squash window after the arc ends.
      const prevWasJump = !b.jump && (!!a.jump || !!a.glide || !!a.climb)
      const afterLanding = prevWasJump && x - a.x < 0.5 ? 1 - (x - a.x) / 0.5 : 0
      const y = a.y + (b.y - a.y) * s
      return { x: ox + x, y: oy + y, arc: -1, air: -1, glide: -1, landing: afterLanding, ground: oy + y, frame: oy + y }
    }
  }
  const last = path[path.length - 1]
  return { x: ox + last.x, y: oy + last.y, arc: -1, air: -1, glide: -1, landing: 0, ground: oy + last.y, frame: oy + last.y }
}

/** Highest point of an airborne leg (`PathSample.air`), in world units. */
export function airPeak(zone: ZoneSpec, leg: number) {
  const a = zone.path[leg - 1]
  const b = zone.path[leg]
  let peak = -Infinity
  for (let k = 0; k <= 16; k++) peak = Math.max(peak, samplePath(zone, (a.x + ((b.x - a.x) * k) / 16) / zoneWidth(zone)).y)
  return peak
}

/** Horizontal speed (world units per second) the path asks for at local progress p, if it sets one. */
export function paceAt(zone: ZoneSpec, p: number): number | undefined {
  const x = Math.min(Math.max(p, 0), 1) * zoneWidth(zone)
  const next = zone.path.find((node, i) => i > 0 && x < node.x)
  return next?.pace
}

/**
 * Moments that cannot be paused once begun, in story units: every transition (a scene
 * change), and every time he leaves the ground (a jump, a thermal climb, a glide). Letting
 * go of the controls inside one does not stop him; he plays it through to solid ground, a
 * platform or a cloud, and the controls wait. He never hangs in mid-air. The title screen's
 * stretch-and-fall reaches back to 0, so walking back always ends on the title screen.
 */
export const atomicRanges: [number, number][] = segments.flatMap((seg): [number, number][] => {
  if (seg.kind === 'transition') return [[seg.transition.id === 'stretchFall' ? 0 : seg.start, seg.end]]
  const width = zoneWidth(seg.zone)
  const span = seg.end - seg.start
  return seg.zone.path.flatMap((node, i): [number, number][] => {
    if (!(node.jump || node.climb || node.glide) || i === 0) return []
    return [[seg.start + (seg.zone.path[i - 1].x / width) * span, seg.start + (node.x / width) * span]]
  })
})
