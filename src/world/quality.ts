// Quality levels for the governor, and where each kind of device starts.

import { deviceProfile } from './device'

export interface QualityLevel {
  dpr: number
  /** Ink outlines on props (the character always keeps his). */
  outlines: boolean
}

/** Best first. Pixel ratios step down to 1, then prop outlines go. */
export function qualityLevels(): QualityLevel[] {
  const { coarse } = deviceProfile()
  const cap = Math.min(window.devicePixelRatio || 1, coarse ? 1.5 : 1.75)
  const levels: QualityLevel[] = []
  for (let d = cap; d > 1.001; d -= 0.25) levels.push({ dpr: Math.round(d * 100) / 100, outlines: true })
  levels.push({ dpr: 1, outlines: true }, { dpr: 1, outlines: false })
  return levels
}

/** Where a device starts: capable ones at full quality, weaker ones lower so the first seconds are smooth. */
export function startLevel(levels: QualityLevel[]) {
  const { tier } = deviceProfile()
  if (tier === 'low') return levels.length - 1
  if (tier === 'mid') return Math.max(0, levels.findIndex((l) => l.dpr <= 1.25))
  return 0
}
