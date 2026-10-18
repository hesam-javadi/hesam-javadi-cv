// Face measurements shared by the head model, its face shader and the animator (which moves the
// brows, eyes and mouth), so they always agree. Heights ending in _REL are above the skull centre.

/** Head centre above the head joint. */
export const HEAD_C = 0.31
/** Eye centres: distance from the middle, and height. */
export const EYE_X = 0.108
export const EYE_Y_REL = 0.012
export const EYE_Y = HEAD_C + EYE_Y_REL
/** Brow centres at rest: distance from the middle, and height. */
export const BROW_X = 0.12
export const BROW_Y_REL = 0.06
export const BROW_Y = HEAD_C + BROW_Y_REL
