// The skinned body: one mesh for him and his clothes, one for the ink around it. It must be
// mounted inside the character's root group, next to the joints it follows.

import { useLayoutEffect, useRef } from 'react'
import { Matrix4, Skeleton, type Bone, type BufferGeometry, type SkinnedMesh, type Texture } from 'three'
import type { OutfitId } from '../conductor/timeline'
import { deviceProfile } from '../device'
import { buildBody } from './bodyShape'
import { paintBody } from './bodyPaint'
import { inkMaterial, noRaycast } from './ink'
import { outfits } from './outfits'
import { BONES } from './rig'
import { softToon } from './toon'

interface Look {
  geometry: BufferGeometry
  material: ReturnType<typeof softToon>
  texture: Texture
}

const looks = new Map<OutfitId, Look>()

/** An outfit's mesh and cloth, made the first time it is worn. */
function lookFor(id: OutfitId): Look {
  let look = looks.get(id)
  if (!look) {
    const texture = paintBody(outfits[id], deviceProfile().tier === 'low' ? 512 : 1024)
    look = { geometry: buildBody(outfits[id]), texture, material: softToon({ map: texture }) }
    looks.set(id, look)
  }
  return look
}

/** Make the outfits ahead of time, one per idle moment, so changing clothes never drops a frame. */
let warming = false
function warm() {
  if (warming) return
  warming = true
  const idle = window.requestIdleCallback ?? ((fn: () => void) => window.setTimeout(fn, 200))
  const next = () => {
    const id = (Object.keys(outfits) as OutfitId[]).find((o) => !looks.has(o))
    if (!id) return
    lookFor(id)
    idle(next)
  }
  idle(next)
}

/** Weight of the body's outline, in CSS pixels. */
const INK_PX = 1.9

export default function Body({ outfit }: { outfit: OutfitId }) {
  const skin = useRef<SkinnedMesh>(null)
  const ink = useRef<SkinnedMesh>(null)
  const look = lookFor(outfit)

  useLayoutEffect(() => {
    const root = skin.current?.parent
    if (!root) return
    const joints = BONES.map(([name]) => {
      const j = root.getObjectByName(name)
      if (!j) throw new Error(`Character joint missing: ${name}`)
      // three only reads each bone's world matrix, so the plain groups serve as bones
      return j as unknown as Bone
    })
    const skeleton = new Skeleton(joints, BONES.map(([, x, y, z]) => new Matrix4().makeTranslation(-x, -y, -z)))
    skin.current?.bind(skeleton, new Matrix4())
    ink.current?.bind(skeleton, new Matrix4())
    warm()
    return () => skeleton.dispose()
  }, [])

  return (
    <>
      <skinnedMesh ref={skin} geometry={look.geometry} material={look.material} frustumCulled={false} raycast={noRaycast} />
      <skinnedMesh ref={ink} geometry={look.geometry} material={inkMaterial(INK_PX, true, true)} frustumCulled={false} raycast={noRaycast} />
    </>
  )
}
