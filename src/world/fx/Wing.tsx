// A paraglider wing: a row of cells along an arc with lines down to the pilot's harness.
// Used in the Parbaz zone (thermals and glides) and by the receipt-wing and glide-drape
// transitions. `open` (0..1) inflates it; the receipt variant is paper-white with print.

import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Line } from '@react-three/drei'
import { Vector3, type Group } from 'three'
import { Block } from '../character/primitives'
import { OUTLINE } from '../character/toon'

const CELLS = 11
const RADIUS = 1.75
const SPREAD = 1.05

export type WingVariant = 'coral' | 'receipt'

const palettes: Record<WingVariant, string[]> = {
  coral: ['#ff7a59', '#ffc93c', '#ff7a59', '#2bb3a3', '#ffffff'],
  receipt: ['#fffdf6'],
}

function cellPose(i: number) {
  const a = -SPREAD + (i / (CELLS - 1)) * SPREAD * 2
  return { a, x: Math.sin(a) * RADIUS, y: Math.cos(a) * RADIUS - RADIUS }
}

/**
 * The canopy and lines in pilot-local space: origin at the pilot's feet, pilot ~2.08 tall.
 * `getOpen` is read every frame so the parent can drive it without re-rendering.
 */
export function WingRig({ getOpen, variant = 'coral', height = 3.5 }: { getOpen: () => number; variant?: WingVariant; height?: number }) {
  const canopy = useRef<Group>(null)
  const root = useRef<Group>(null)
  const colors = palettes[variant]
  const lines = useMemo(() => {
    const out: [Vector3, Vector3][] = []
    for (let i = 0; i < CELLS; i += 2) {
      const c = cellPose(i)
      const side = c.x >= 0 ? 1 : -1
      out.push([new Vector3(c.x, height + c.y - 0.08, 0), new Vector3(side * 0.22, 1.05, 0.02)])
    }
    return out
  }, [height])

  useFrame((state) => {
    const open = getOpen()
    if (root.current) root.current.visible = open > 0.01
    if (!canopy.current || open <= 0.01) return
    const span = 0.25 + open * 0.75
    canopy.current.scale.set(span, 0.4 + open * 0.6, 1)
    canopy.current.position.y = height - (1 - open) * 1.2
    canopy.current.rotation.z = Math.sin(state.clock.elapsedTime * 1.3) * 0.04
  })

  return (
    <group ref={root}>
      <group ref={canopy} position={[0, height, 0]}>
        {Array.from({ length: CELLS }, (_, i) => {
          const c = cellPose(i)
          return (
            <group key={i} position={[c.x, c.y, 0]} rotation={[0, 0, -c.a]}>
              <Block
                size={[0.36, 0.16, 0.85]}
                radius={0.07}
                color={colors[i % colors.length]}
                outline={OUTLINE.small}
              />
              {variant === 'receipt' && (
                <>
                  <Block size={[0.22, 0.02, 0.02]} radius={0.005} color="#9aa0a8" position={[0, 0.085, 0.2]} outline={0} />
                  <Block size={[0.16, 0.02, 0.02]} radius={0.005} color="#9aa0a8" position={[0, 0.085, -0.05]} outline={0} />
                </>
              )}
            </group>
          )
        })}
      </group>
      {lines.map(([a, b], i) => (
        <Line key={i} points={[a, b]} color="#1f2a36" lineWidth={1.2} transparent opacity={0.8} />
      ))}
    </group>
  )
}
