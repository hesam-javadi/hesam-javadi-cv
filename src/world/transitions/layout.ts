// World positions of transition set pieces, shared by choreographies and their props.

import { zones } from '../conductor/timeline'

const aboutEnd = zones.about.origin[0] + zones.about.path[zones.about.path.length - 1].x
const pasargadStart = zones.pasargad.origin[0]

export const CARD_SWIPE = {
  /** The giant POS terminal stands between the About and Pasargad zones. */
  posX: aboutEnd + (pasargadStart - aboutEnd) * 0.68,
  /** Height of the swipe slot on top of the terminal. */
  slotY: 2.45,
  cardStartX: aboutEnd - 4,
}

const pasargadEnd = zones.pasargad.origin[0] + zones.pasargad.path[zones.pasargad.path.length - 1].x

export const RECEIPT_WING = {
  /** The receipt kiosk just past the end of the merchant street. */
  kioskX: pasargadEnd + 0.95,
  slotY: 1.4,
  /** The paper wing turns into the real wing (and the outfit changes) here. */
  swap: 0.6,
}

export const GLIDE_DRAPE = {
  /** He is covered by the wing between these points, so the outfit swaps at `swap`. */
  coverStart: 0.74,
  swap: 0.84,
  coverEnd: 0.93,
}

const end = (id: keyof typeof zones) => zones[id].origin[0] + zones[id].path[zones[id].path.length - 1].x

export const MARKET_CRASH = {
  /** The red candle that drops like an elevator. */
  candleX: end('kasbotech') + 0.9,
  /** Where the box waits on the conveyor at the bottom, and where it rides to. */
  boxX: end('kasbotech') + 2.6,
  boxEndX: zones.rahkar.origin[0] - 1.4,
  floorY: zones.rahkar.origin[1],
  swap: 0.8,
}

export const CRANE_HATCH = {
  /** The floor hatch just past the warehouse; the crane lowers him through it. */
  hatchX: end('rahkar') + 1.8,
  floorY: zones.rahkar.origin[1],
  belowY: zones.skills.origin[1],
  swap: 0.62,
}

export const MONITOR_PRINT = {
  monitorX: end('skills') + 1.5,
  printerX: zones.education.origin[0] - 2.4,
  floorY: zones.skills.origin[1],
  swap: 0.62,
}

export const PAPER_PLANE = {
  launchX: end('education') + 0.9,
  floorY: zones.education.origin[1],
  swap: 0.52,
}
