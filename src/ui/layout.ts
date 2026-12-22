/**
 * Phones held sideways: too short for a panel above him or below him, so panels take a column
 * on the right, he walks on the left, and the walk buttons sit in the bottom corners.
 */
export const SIDEWAYS = '(max-height: 480px) and (orientation: landscape)'

/**
 * Compact panels: along the bottom with him framed above, or in the sideways column. Must match
 * the CSS breakpoint every panel uses.
 */
export const DOCKED = `(max-width: 760px), (max-aspect-ratio: 9/10), ${SIDEWAYS}`

/** How much larger the cards are drawn on big monitors. Must match Journey.module.css. */
export function panelScale() {
  const { innerWidth: w, innerHeight: h } = window
  if (w >= 2400 && h >= 1250) return 1.45
  return w >= 1900 && h >= 1000 ? 1.2 : 1
}
