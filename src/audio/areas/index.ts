import type { ZoneId } from '../../world/conductor/timeline'
import { about } from './about'
import { contact } from './contact'
import { education } from './education'
import { hero } from './hero'
import { kasbotech } from './kasbotech'
import { parbaz } from './parbaz'
import { pasargad } from './pasargad'
import { rahkar } from './rahkar'
import { skills } from './skills'
import type { AreaSound } from './types'

export const areas: Record<ZoneId, AreaSound> = { hero, about, pasargad, parbaz, kasbotech, rahkar, skills, education, contact }
