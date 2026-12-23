// The title screen: silent until Start, then almost nothing, just the theme's first chords.
import type { AreaSound } from './types'

export const hero: AreaSound = {
  surface: () => 'soft',
  echo: 0.35,
  ambience: (bed) => {
    bed.air({ f: 420, g: 0.1, sway: { every: 9, depth: 0.5 } })
  },
  music: {
    chords: ['D3 A3 D4 F#4', 'D3 A3 C#4 F#4', 'G3 B3 D4 A4', 'A3 D4 E4 A4'],
    pad: 0.3,
    arp: { play: 'keys', pattern: '1...3...4.......', gain: 0.1 },
  },
}
