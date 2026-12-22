// Many small shapes drawn as one. The area is full of little parts that never move on their
// own; merged with a colour per part they cost one draw call, plus one for all their ink.

import { useContext, useEffect, useMemo } from 'react'
import { MeshBasicMaterial, MeshToonMaterial } from 'three'
import { inkMaterial, noRaycast } from '../../character/ink'
import { OUTLINE, OutlineContext, toonRamp } from '../../character/toon'
import { mergeBody, mergeInk, type Piece } from './pieces'

const toon = new MeshToonMaterial({ vertexColors: true, gradientMap: toonRamp })
const unlit = new MeshBasicMaterial({ vertexColors: true })

/**
 * Draws the pieces as one mesh. `make` must be a stable function (declare it outside the
 * component), or one that changes only when the shapes do.
 */
export function Batch({ make, outline = OUTLINE.small, glow }: { make: () => Piece[]; outline?: number; /** Ignore the lights: lit screens, distant scenery. */ glow?: boolean }) {
  const outlines = useContext(OutlineContext)
  const { body, ink } = useMemo(() => {
    const pieces = make()
    const merged = { body: mergeBody(pieces), ink: outline > 0 ? mergeInk(pieces) : null }
    pieces.forEach((p) => p.geometry.dispose())
    return merged
  }, [make, outline])
  useEffect(
    () => () => {
      body.dispose()
      ink?.dispose()
    },
    [body, ink],
  )
  return (
    <mesh geometry={body} material={glow ? unlit : toon}>
      {outlines && ink && <mesh geometry={ink} material={inkMaterial(outline)} raycast={noRaycast} />}
    </mesh>
  )
}
