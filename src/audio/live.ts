// Plays the game's sound while it runs. It only watches: the story position (which areas,
// cues and scene changes he is passing) and the shared events. It loads after Start.

import { conductor } from '../world/conductor/conductor'
import type { WorldEvent } from '../world/events'
import { activeZoneAt, resolve, samplePath, segments, zoneWidth, zones, type ZoneId, type ZoneSpec } from '../world/conductor/timeline'
import { fx } from '../world/shared'
import { Bed, type Moment } from './ambience'
import { areas } from './areas'
import { LEVELS, outOn, type Mixer } from './mixer'
import { Music } from './music'
import { scenes } from './scenes'
import { REACTIONS, TIRES, footstep, isSound, landing, sounds, type SoundId } from './sounds'

export interface PlayOptions {
  gain?: number
  pitch?: number
}

interface PlacedCue extends PlayOptions {
  /** Story position. */
  u: number
  play: SoundId
  /** 1 only when walking forward, -1 only when walking back, 0 both. */
  dir: 1 | -1 | 0
}

/** Every position-bound sound in the game, in story order. */
function placeCues(): PlacedCue[] {
  const list: PlacedCue[] = []
  for (const s of segments) {
    const span = s.end - s.start
    if (s.kind === 'transition') {
      for (const { at, forward, ...cue } of scenes[s.transition.id]) list.push({ ...cue, u: s.start + at * span, dir: forward ? 1 : 0 })
      continue
    }
    if (s.zone.id === 'hero') continue
    const width = zoneWidth(s.zone)
    for (const { x, ...cue } of areas[s.zone.id].cues ?? []) list.push({ ...cue, u: s.start + (x / width) * span, dir: 1 })
    // The area's text panel arriving, from either side.
    list.push({ play: 'panel', u: s.start + s.zone.panel[0] * span, dir: 1 })
    if (s.zone.panel[1] < 1) list.push({ play: 'panel', u: s.start + s.zone.panel[1] * span, dir: -1 })
  }
  return list.sort((a, b) => a.u - b.u)
}

/** Seconds standing still before the music steps further back for reading. */
const READING_AFTER = 40

export class LiveSound {
  private mixer: Mixer
  private music: Music
  private beds = new Map<ZoneId, { bed: Bed; silentFor: number }>()
  private cues = placeCues()
  private u = conductor.smooth
  private zone = activeZoneAt(conductor.smooth)
  private snap = conductor.snap.phase
  private rush: GainNode
  private rushTone: BiquadFilterNode
  private plays = new Map<SoundId, number>()
  private lastPlay = new Map<SoundId, number>()
  private still = 0

  constructor(mixer: Mixer) {
    this.mixer = mixer
    this.music = new Music(mixer)
    // Air rushing past him: follows the wind streaks the scene changes already draw.
    const { ctx } = mixer
    const src = ctx.createBufferSource()
    src.buffer = mixer.noise.pink
    src.loop = true
    this.rushTone = ctx.createBiquadFilter()
    this.rushTone.type = 'bandpass'
    this.rushTone.Q.value = 0.7
    this.rush = ctx.createGain()
    this.rush.gain.value = 0
    src.connect(this.rushTone).connect(this.rush).connect(mixer.buses.sfx)
    src.start()
  }

  play(id: SoundId, { gain = 1, pitch = 1 }: PlayOptions = {}) {
    const now = this.mixer.ctx.currentTime
    // The same sound twice in one instant is only louder, never better.
    if (now - (this.lastPlay.get(id) ?? -1) < 0.02) return
    this.lastPlay.set(id, now)
    sounds[id](outOn(this.mixer, 'sfx', now, gain, pitch))
  }

  event(e: WorldEvent) {
    const now = this.mixer.ctx.currentTime
    switch (e.type) {
      case 'jump':
        // The same event starts the journey and answers Space with nothing in reach.
        this.play(conductor.smooth < 0.05 ? 'start' : 'jump')
        break
      case 'teleported':
        this.u = conductor.smooth
        if (conductor.reducedMotion) this.play('teleport-in')
        break
      case 'nudge-start':
        this.play('knock')
        break
      case 'pointer-click':
        if (activeZoneAt(conductor.smooth) !== 'contact') this.play('pop')
        break
      case 'step':
        // His legs keep moving under the wing; only feet on the ground are heard.
        if (!this.airborne()) this.step(e.foot === 'left' ? 0 : 1)
        break
      case 'takeoff':
        this.play(this.winged() ? 'wing-open' : 'jump')
        break
      case 'land':
        if (this.winged()) this.play('wing-close', { gain: 0.7 })
        landing(outOn(this.mixer, 'sfx', now), this.surface())
        break
      case 'coin':
        this.play(activeZoneAt(conductor.smooth) === 'education' ? 'star' : 'coin')
        break
      case 'scene-cue':
        if (isSound(e.cue)) this.play(e.cue)
        else if (import.meta.env.DEV) console.warn(`No sound named "${e.cue}"`)
        break
      case 'action-ready':
        this.play('ready')
        break
      case 'action':
        this.play(areas[activeZoneAt(conductor.smooth)].actions?.[e.id] ?? 'boop')
        break
      case 'firework':
        if (e.auto) this.playTiring('firework')
        else this.play('firework')
        break
      case 'finish':
        this.play('finale')
        break
      case 'reaction':
        if (REACTIONS[e.id]) this.play(REACTIONS[e.id])
        break
    }
  }

  frame(dt: number, plain: boolean) {
    const u = conductor.smooth
    const now = this.mixer.ctx.currentTime
    const moving = u !== this.u
    this.passCues(this.u, u)
    this.u = u

    // Section links: he snaps away and re-forms.
    if (conductor.snap.phase !== this.snap) {
      this.snap = conductor.snap.phase
      if (this.snap === 'out') this.play('teleport-out')
      if (this.snap === 'in') this.play('teleport-in')
    }

    const zone = activeZoneAt(u)
    if (zone !== this.zone) {
      const year = zones[zone].year
      if (year && year !== zones[this.zone].year) this.play('year')
      this.zone = zone
      this.plays.clear()
      this.mixer.room.gain.setTargetAtTime(areas[zone].echo, now, 0.4)
    }

    this.mixer.world.gain.setTargetAtTime(plain ? 0 : 1, now, 0.3)
    if (plain) return
    this.updateBeds(u, dt)
    this.still = moving ? 0 : this.still + dt
    this.mixer.buses.music.gain.setTargetAtTime(LEVELS.music * (this.still > READING_AFTER ? 0.45 : 1), now, 2)
    this.music.update(areas[zone], moving, dt)

    const speed = Math.min(fx.speed, 1.2)
    this.rush.gain.setTargetAtTime(resolve(u).segment.kind === 'transition' ? speed * 0.5 : 0, now, 0.12)
    this.rushTone.frequency.setTargetAtTime(450 + speed * 1100, now, 0.15)
  }

  /** Plays what he walked past this frame. */
  private passCues(from: number, to: number) {
    // A leap is a section jump (or a dev tool), not a walk.
    if (from === to || Math.abs(to - from) > 0.25) return
    const dir = to > from ? 1 : -1
    const [low, high] = dir > 0 ? [from, to] : [to, from]
    for (const cue of this.cues) {
      if (cue.u <= low) continue
      if (cue.u > high) break
      if (cue.dir === 0 || cue.dir === dir) this.play(cue.play, cue)
    }
  }

  private updateBeds(u: number, dt: number) {
    const { segment, local } = resolve(u)
    const weights = new Map<ZoneId, number>()
    let moment: Moment | null = null
    if (segment.kind === 'zone') {
      weights.set(segment.zone.id, 1)
      moment = this.moment(segment.zone, local)
    } else {
      weights.set(segment.transition.from, Math.max(0, 1 - local * 1.6))
      weights.set(segment.transition.to, Math.max(0, local * 1.6 - 0.6))
    }
    for (const [id, w] of weights) {
      if (w > 0 && !this.beds.has(id)) this.beds.set(id, { bed: new Bed(this.mixer, areas[id].ambience), silentFor: 0 })
    }
    for (const [id, entry] of this.beds) {
      const w = weights.get(id) ?? 0
      entry.bed.update(w, w === 1 ? moment : null)
      entry.silentFor = w > 0 ? 0 : entry.silentFor + dt
      if (entry.silentFor > 2.5) {
        entry.bed.stop()
        this.beds.delete(id)
      }
    }
  }

  private moment(zone: ZoneSpec, local: number): Moment {
    const s = samplePath(zone, local)
    const airborne = !!zone.wing && (s.arc >= 0 || s.glide >= 0)
    return { x: local * zoneWidth(zone), flying: airborne, climbing: airborne && s.arc >= 0 && s.arc < 0.72 }
  }

  private step(side: 0 | 1) {
    footstep(outOn(this.mixer, 'sfx', this.mixer.ctx.currentTime), this.surface(), side)
  }

  private airborne() {
    const { segment, local } = resolve(conductor.smooth)
    if (segment.kind !== 'zone') return false
    const s = samplePath(segment.zone, local)
    return s.arc >= 0 || s.glide >= 0
  }

  private winged() {
    const { segment } = resolve(conductor.smooth)
    return segment.kind === 'zone' && !!segment.zone.wing
  }

  /** The ground under him right now; in a scene change, that of the nearer area's edge. */
  private surface() {
    const { segment, local } = resolve(conductor.smooth)
    if (segment.kind === 'zone') {
      const { zone } = segment
      const s = samplePath(zone, local)
      return areas[zone.id].surface(s.x - zone.origin[0], s.ground - zone.origin[1])
    }
    const near = zones[local < 0.5 ? segment.transition.from : segment.transition.to]
    const edge = near.path[local < 0.5 ? near.path.length - 1 : 0]
    return areas[near.id].surface(edge.x, edge.y)
  }

  /** For sounds the game repeats by itself: quieter each time, then silent until he moves on. */
  private playTiring(id: SoundId) {
    const limit = TIRES[id] ?? 5
    const n = this.plays.get(id) ?? 0
    this.plays.set(id, n + 1)
    if (n < limit) this.play(id, { gain: 0.7 * (1 - n / limit) })
  }
}
