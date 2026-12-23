import type { CSSProperties } from 'react'
import { resume } from '../../data/resume'
import s from './SkillsPanel.module.css'

type Rarity = 'legendary' | 'epic' | 'rare' | 'common'

const rarityOf = (level: number): Rarity =>
  level >= 90 ? 'legendary' : level >= 75 ? 'epic' : level >= 60 ? 'rare' : 'common'

const legend: { rarity: Rarity; label: string }[] = [
  { rarity: 'legendary', label: 'Legendary' },
  { rarity: 'epic', label: 'Epic' },
  { rarity: 'rare', label: 'Rare' },
  { rarity: 'common', label: 'Handy' },
]

// Spread the "collected" moment of every slot across the zone, in data order.
const total = resume.skills.reduce((n, g) => n + g.skills.length, 0)
const atFor = (i: number) => (total > 1 ? 0.08 + (0.62 * i) / (total - 1) : 0.08).toFixed(3)

export default function SkillsPanel() {
  let index = 0

  return (
    <article className={s.root} aria-labelledby="skills-title">
      <header className={s.head}>
        <h2 id="skills-title" className={s.title}>
          Skills
        </h2>
        <p className={s.sub}>Collected along the way</p>
      </header>

      <div className={s.groups}>
        {resume.skills.map((group) => (
          <section key={group.category} className={s.group}>
            <h3 className={s.category}>{group.category}</h3>
            <ul className={s.grid}>
              {group.skills.map((skill) => {
                const rarity = rarityOf(skill.level)
                const style = { '--at': atFor(index++) } as CSSProperties
                return (
                  <li key={skill.name} className={s.slot} data-rarity={rarity} style={style}>
                    <span className={s.item}>
                      <span className={s.name}>{skill.name}</span>
                      <span className={s.srOnly}> ({legend.find((l) => l.rarity === rarity)?.label.toLowerCase()})</span>
                    </span>
                  </li>
                )
              })}
            </ul>
          </section>
        ))}
      </div>

      <footer className={s.legend}>
        <p className={s.srOnly}>
          Frame color shows how deep my experience is: legendary, epic, rare or handy.
        </p>
        <ul className={s.legendList} aria-hidden="true">
          {legend.map((l) => (
            <li key={l.rarity} className={s.legendItem} data-rarity={l.rarity}>
              <span className={s.swatch} />
              {l.label}
            </li>
          ))}
        </ul>
      </footer>
    </article>
  )
}
