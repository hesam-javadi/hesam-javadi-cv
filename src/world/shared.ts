// Plain shared state with no Three.js dependency, so DOM code can read it without pulling
// the 3D engine into the main bundle.

/** Client-pixel position where the hero character's feet should stand (from the DOM name). */
export const heroAnchor = { x: 0, y: 0, ready: false }

/**
 * Where the character's head is on screen (CSS px), updated every frame by the character.
 * DOM panels use it to point speech bubbles and labels at him.
 */
export const screenHead = { x: 0, y: 0, visible: false }

/** Where the character's feet are on screen (CSS px), for hints that sit on the ground below him. */
export const screenFeet = { x: 0, y: 0, visible: false }

/** 0..1 strength of the wind streaks, and their direction (screen-space, normalized). Set by transitions. */
export const fx = { speed: 0, dirX: 0, dirY: 1 }
