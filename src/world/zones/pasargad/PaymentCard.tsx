// The payment card and check mark shared by the area and the card-swipe scene change into it.

import { OUTLINE } from '../../character/toon'
import { Block, Part } from '../kit'
import { CORAL, NAVY } from './palette'

/** A giant payment card. Chip, stripe and contactless arcs; no brand marks. */
export function PaymentCard({ color = CORAL }: { color?: string }) {
  return (
    <group>
      <Block size={[2.0, 0.08, 1.25]} radius={0.04} color={color} />
      <Block size={[0.34, 0.02, 0.26]} radius={0.04} color="#e8d9a8" position={[-0.55, 0.05, -0.15]} outline={OUTLINE.small} />
      <Block size={[1.8, 0.015, 0.12]} radius={0.01} color={NAVY} position={[0, 0.045, 0.38]} outline={0} />
      {[0.12, 0.2, 0.28].map((r) => (
        <Part key={r} color={NAVY} position={[0.62, 0.045, -0.18]} rotation={[-Math.PI / 2, 0, 0]} outline={0}>
          <torusGeometry args={[r, 0.012, 4, 12, Math.PI * 0.6]} />
        </Part>
      ))}
    </group>
  )
}

/** A drawn check mark (the label font has no ✓ glyph). */
export function Check({ color = '#05101c', ...props }: { color?: string; position?: [number, number, number]; scale?: number }) {
  return (
    <group {...props}>
      <Block size={[0.05, 0.12, 0.02]} radius={0.02} color={color} position={[-0.04, -0.02, 0]} rotation={[0, 0, 0.8]} outline={0} />
      <Block size={[0.05, 0.22, 0.02]} radius={0.02} color={color} position={[0.04, 0.02, 0]} rotation={[0, 0, -0.6]} outline={0} />
    </group>
  )
}
