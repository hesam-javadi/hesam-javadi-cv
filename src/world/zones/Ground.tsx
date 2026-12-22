import { useMemo } from 'react'
import type { ZoneSpec } from '../conductor/timeline'
import { Block } from '../character/primitives'

/**
 * Platforms under every walking segment of a zone path. Each zone passes its own
 * colors; the top face sits exactly at the path height.
 */
export default function Ground({
  zone,
  top,
  side,
  depth = 2.4,
  thickness = 1.2,
  outline = 2.2,
  filter,
}: {
  zone: ZoneSpec
  top: string
  side?: string
  depth?: number
  thickness?: number
  outline?: number
  /** Return false to skip a walking segment (for platforms built as custom set pieces). */
  filter?: (y: number, x0: number, x1: number) => boolean
}) {
  const blocks = useMemo(() => {
    const out: { x: number; y: number; w: number }[] = []
    const path = zone.path
    for (let i = 1; i < path.length; i++) {
      const a = path[i - 1]
      const b = path[i]
      if (b.jump || b.climb) continue
      if (filter && !filter(Math.min(a.y, b.y), a.x, b.x)) continue
      out.push({ x: (a.x + b.x) / 2, y: Math.min(a.y, b.y), w: b.x - a.x + 0.9 })
    }
    if (path.length === 1) out.push({ x: 0, y: path[0].y, w: 6 })
    return out
  }, [zone, filter])

  const [ox, oy] = zone.origin
  return (
    <group position={[ox, oy, 0]}>
      {blocks.map((b, i) => (
        <group key={i} position={[b.x, b.y, 0]}>
          {/* Its top stays just under the cover's: level with it, the two flickered in stripes. */}
          <Block size={[b.w, thickness - 0.04, depth]} radius={0.16} color={side ?? top} position={[0, -thickness / 2 - 0.02, 0]} outline={outline} />
          <Block size={[b.w + 0.04, 0.16, depth + 0.04]} radius={0.07} color={top} position={[0, -0.08, 0]} outline={outline} />
        </group>
      ))}
    </group>
  )
}
