import { Vector3 } from 'three'
import type { OutfitId } from '../conductor/timeline'
import type { SpecialPose } from './pose'

export type ExpressionId = 'neutral' | 'smile' | 'surprised' | 'focused' | 'annoyed' | 'happy' | 'strained' | 'dizzy'

/**
 * What the director wants the character to do this frame. The director writes it from
 * the story position; the animator reads it and adds the live layers (pointer, reactions).
 */
export interface CharacterDriver {
  position: Vector3
  /** Facing yaw target in radians; 0 faces the camera. */
  yaw: number
  /** Snap yaw instead of damping (after teleports hidden by transitions). */
  snapYaw: boolean
  scale: number
  /** How grown up he is: 0 = the schoolboy, 1 = today. */
  age: number
  /** Body squash: <1 squashes, >1 stretches (volume preserving). */
  squash: number
  /** 0..1, flattens the body like a card. */
  flatten: number
  legStretch: number
  torsoStretch: number
  armStretch: number
  /** Signed walking speed in world units per second. */
  speed: number
  /** Accumulated walking distance, drives the step phase. */
  distance: number
  /** 0..1 inside a jump arc, -1 on the ground. */
  arc: number
  landing: number
  special: SpecialPose | null
  specialWeight: number
  expression: ExpressionId | null
  outfit: OutfitId
  /** Pointer reactions allowed (off during transitions). */
  interactive: boolean
  /** Weight of head/eye pointer tracking. */
  look: number
  /** True while he is being walked or carried; suppresses idle fidgets. */
  busy: boolean
  /** Walk, never run, whatever the travel speed (the zones' fixed pace). */
  stroll: boolean
}

export const driver: CharacterDriver = {
  position: new Vector3(0, 16, 0),
  yaw: 0,
  snapYaw: true,
  scale: 1,
  age: 1,
  squash: 1,
  flatten: 0,
  legStretch: 1,
  torsoStretch: 1,
  armStretch: 1,
  speed: 0,
  distance: 0,
  arc: -1,
  landing: 0,
  special: null,
  specialWeight: 0,
  expression: null,
  outfit: 'classic',
  interactive: true,
  look: 1,
  busy: false,
  stroll: false,
}
