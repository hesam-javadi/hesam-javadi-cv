import type { OutfitId } from '../conductor/timeline'

export type AccessoryId =
  | 'lanyard'
  | 'helmet'
  | 'harness'
  | 'variometer'
  | 'gloves'
  | 'badge'
  | 'tie'
  | 'headset'
  | 'cap'
  | 'scanner'
  | 'headphones'
  | 'hood'
  | 'backpack'
  | 'pencil'

export interface Outfit {
  id: OutfitId
  label: string
  top: {
    color: string
    sleeve: 'short' | 'long'
    fit?: 'loose'
    cuff?: string
    /** Knitted bands at the hem, cuffs and collar. */
    rib?: boolean
    /** What shows at the collar and inside the open layer. */
    inner?: string
    /** Height of the hem above the ground. */
    hem?: number
    /** A jacket, vest or overshirt worn open on top. `gap` is half the opening, in radians. */
    layer?: { color: string; trim?: string; hem: number; gap: number; sleeves: boolean }
  }
  bottom: { color: string; seam: string; cloth: 'denim' | 'chino' | 'cargo' | 'dress' | 'jersey'; cuff?: string; width?: number; hem?: number }
  shoes: { style: 'sneaker' | 'boot' | 'dress'; upper: string; panel: string; sole: string; collar: string; tab: string; lace: string }
  accessories: AccessoryId[]
}

/** The look from the reference: chalk-white tee, light denim, white trainers. */
const classic: Outfit = {
  id: 'classic',
  label: 'White tee and light denim',
  top: { color: '#d9dde5', inner: '#cfd4dd', sleeve: 'short' },
  bottom: { color: '#7fa3d0', seam: '#54779f', cloth: 'denim' },
  shoes: { style: 'sneaker', upper: '#dfe3e9', panel: '#b9c3d0', sole: '#f4f5f7', collar: '#c9d0da', tab: '#2a2d33', lace: '#ffffff' },
  accessories: [],
}

export const outfits: Record<OutfitId, Outfit> = {
  classic,
  fintech: {
    id: 'fintech',
    label: 'Navy overshirt with on-site lanyard',
    top: { color: '#d9dde5', inner: '#cfd4dd', sleeve: 'long', cuff: '#2b4d74', layer: { color: '#25456b', hem: 0.86, gap: 0.42, sleeves: true } },
    bottom: { color: '#bda981', seam: '#8f7c57', cloth: 'chino' },
    shoes: { style: 'sneaker', upper: '#dfe3e9', panel: '#a9c4bc', sole: '#f4f5f7', collar: '#c9d0da', tab: '#15324f', lace: '#ffffff' },
    accessories: ['lanyard'],
  },
  paraglider: {
    id: 'paraglider',
    label: 'Paraglider pilot',
    top: { color: '#f0694a', inner: '#1f2a36', sleeve: 'long', cuff: '#1f2a36', fit: 'loose', hem: 0.87 },
    bottom: { color: '#334355', seam: '#1c2631', cloth: 'cargo', width: 1.06 },
    shoes: { style: 'boot', upper: '#7a5539', panel: '#55392a', sole: '#1f1f22', collar: '#5f412c', tab: '#ff7a59', lace: '#ffb48f' },
    accessories: ['helmet', 'harness', 'variometer', 'gloves'],
  },
  trader: {
    id: 'trader',
    label: 'Trading-floor jacket',
    top: { color: '#cfdff2', inner: '#e4eefa', sleeve: 'long', cuff: '#e8f0fa', layer: { color: '#1cab69', trim: '#f2f5f3', hem: 0.84, gap: 0.4, sleeves: true } },
    bottom: { color: '#363e4a', seam: '#232830', cloth: 'dress' },
    shoes: { style: 'dress', upper: '#3a271c', panel: '#2c1d15', sole: '#141414', collar: '#2a1d16', tab: '#2a1d16', lace: '#1b120d' },
    accessories: ['tie', 'headset', 'badge'],
  },
  warehouse: {
    id: 'warehouse',
    label: 'Hi-vis vest and backwards cap',
    top: { color: '#7f8b98', inner: '#6f7b88', sleeve: 'short', layer: { color: '#ff8420', hem: 0.9, gap: 0.24, sleeves: false } },
    bottom: { color: '#6d7353', seam: '#484d35', cloth: 'cargo', width: 1.05 },
    shoes: { style: 'boot', upper: '#96683a', panel: '#6f4724', sole: '#2b2b2b', collar: '#5d3d20', tab: '#ff8a1f', lace: '#e8c48f' },
    accessories: ['cap', 'scanner'],
  },
  hoodie: {
    id: 'hoodie',
    label: 'Night-shift hoodie and headphones',
    top: { color: '#3b4359', inner: '#2c3345', sleeve: 'long', cuff: '#2c3345', rib: true, fit: 'loose', hem: 0.87 },
    bottom: { color: '#4a5162', seam: '#2b2f3a', cloth: 'jersey', cuff: '#363c4b', width: 1.03, hem: 0.085 },
    shoes: { style: 'sneaker', upper: '#e8eaee', panel: '#b9c0cd', sole: '#e9ebef', collar: '#d3d8e0', tab: '#38d6e0', lace: '#ffffff' },
    accessories: ['hood', 'headphones'],
  },
  student: {
    id: 'student',
    label: 'Crewneck, backpack and a pencil',
    top: { color: '#2b4b8c', inner: '#ffd34d', sleeve: 'long', cuff: '#ffd34d', rib: true, fit: 'loose', hem: 0.88 },
    bottom: { color: '#7fa3d0', seam: '#54779f', cloth: 'denim' },
    shoes: { style: 'sneaker', upper: '#dfe3e9', panel: '#ffd34d', sole: '#f4f5f7', collar: '#c9d0da', tab: '#24407a', lace: '#ffffff' },
    accessories: ['backpack', 'pencil'],
  },
}

/** Head gear that covers the quiff. */
export const hidesHair = (o: Outfit) => o.accessories.some((a) => a === 'helmet' || a === 'cap')
export const GLOVE = '#26313f'

export const SKIN = '#e4aa86'
export const SKIN_SHADE = '#cc9070'
export const HAIR = '#36261d'
/** The short sides: the same dark hair, a touch lighter where the skin shows through. */
export const HAIR_FADE = '#4a392e'
/** Sheen on the combed top. */
export const HAIR_LIGHT = '#433025'
/** His brows are darker than his hair. */
export const BROW = '#22170f'
export const BEARD = '#36271e'
/** Along the top of the beard, where it grows sparser and the skin shows through. */
export const BEARD_SOFT = '#5c4434'
/** The moustache, where his beard is densest. */
export const BEARD_DARK = '#221812'
export const LIP = '#c4766a'
/** The line between his lips. */
export const MOUTH = '#5c2620'
