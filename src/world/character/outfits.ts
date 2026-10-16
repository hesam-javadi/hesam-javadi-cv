import type { OutfitId } from '../conductor/timeline'

export type AccessoryId =
  | 'lanyard'
  | 'overshirt'
  | 'helmet'
  | 'harness'
  | 'variometer'
  | 'gloves'
  | 'traderJacket'
  | 'tie'
  | 'headset'
  | 'hivis'
  | 'cap'
  | 'scanner'
  | 'headphones'
  | 'hood'
  | 'backpack'
  | 'pencil'

export interface Outfit {
  id: OutfitId
  label: string
  top: { color: string; sleeve: 'short' | 'long'; cuff?: string }
  bottom: { color: string; seam: string; cuff?: string }
  shoes: { upper: string; panel: string; sole: string; collar: string; tab: string }
  accessories: AccessoryId[]
}

/** The look from the reference: chalk-white tee, light denim, white high-tops. */
const classic: Outfit = {
  id: 'classic',
  label: 'White tee and light denim',
  top: { color: '#ffffff', sleeve: 'short' },
  bottom: { color: '#93b6e0', seam: '#6f93c4' },
  shoes: { upper: '#ffffff', panel: '#e4e8ee', sole: '#f4f5f7', collar: '#ffffff', tab: '#1c1c1f' },
  accessories: [],
}

export const outfits: Record<OutfitId, Outfit> = {
  classic,
  fintech: {
    id: 'fintech',
    label: 'Navy overshirt with on-site lanyard',
    top: { color: '#1f3b5c', sleeve: 'long', cuff: '#2b4d74' },
    bottom: { color: '#c9b892', seam: '#a8976f' },
    shoes: { upper: '#ffffff', panel: '#dfe9e6', sole: '#f4f5f7', collar: '#ffffff', tab: '#15324f' },
    accessories: ['overshirt', 'lanyard'],
  },
  paraglider: {
    id: 'paraglider',
    label: 'Paraglider pilot',
    top: { color: '#ff7a59', sleeve: 'long', cuff: '#1f2a36' },
    bottom: { color: '#2b3846', seam: '#1c2631' },
    shoes: { upper: '#6b4a32', panel: '#55392a', sole: '#1f1f22', collar: '#6b4a32', tab: '#ff7a59' },
    accessories: ['helmet', 'harness', 'variometer', 'gloves'],
  },
  trader: {
    id: 'trader',
    label: 'Trading-floor jacket',
    top: { color: '#d8e8fb', sleeve: 'long', cuff: '#ffffff' },
    bottom: { color: '#2f3640', seam: '#232830' },
    shoes: { upper: '#2a1d16', panel: '#3a2a20', sole: '#141414', collar: '#2a1d16', tab: '#2a1d16' },
    accessories: ['traderJacket', 'tie', 'headset'],
  },
  warehouse: {
    id: 'warehouse',
    label: 'Hi-vis vest and backwards cap',
    top: { color: '#8e9aa6', sleeve: 'short' },
    bottom: { color: '#6d7353', seam: '#575c41' },
    shoes: { upper: '#8a5a2f', panel: '#6f4724', sole: '#2b2b2b', collar: '#8a5a2f', tab: '#ff8a1f' },
    accessories: ['hivis', 'cap', 'scanner'],
  },
  hoodie: {
    id: 'hoodie',
    label: 'Night-shift hoodie and headphones',
    top: { color: '#2c3242', sleeve: 'long', cuff: '#232838' },
    bottom: { color: '#3a3f4d', seam: '#2b2f3a', cuff: '#2b2f3a' },
    shoes: { upper: '#f2f3f5', panel: '#c9ced8', sole: '#e9ebef', collar: '#f2f3f5', tab: '#38d6e0' },
    accessories: ['hood', 'headphones'],
  },
  student: {
    id: 'student',
    label: 'Crewneck, backpack and a pencil',
    top: { color: '#24407a', sleeve: 'long', cuff: '#ffd34d' },
    bottom: { color: '#93b6e0', seam: '#6f93c4' },
    shoes: { upper: '#ffffff', panel: '#ffd34d', sole: '#f4f5f7', collar: '#ffffff', tab: '#24407a' },
    accessories: ['backpack', 'pencil'],
  },
}

/** Head gear that covers the quiff. */
export const hidesHair = (o: Outfit) => o.accessories.some((a) => a === 'helmet' || a === 'cap')
export const GLOVE = '#26313f'

export const SKIN = '#e9b48c'
export const SKIN_SHADE = '#d79c74'
export const HAIR = '#4a3222'
export const HAIR_FADE = '#86695a'
export const BEARD = '#3d2b20'
export const LIP = '#8a4436'
