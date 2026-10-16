import type { CSSProperties } from 'react'
import { experienceById, formatPeriod } from '../../data/resume'
import s from './RahkarPanel.module.css'

export default function RahkarPanel() {
  const job = experienceById('rahkar')
  const sample = job.links?.[0]
  const count = job.responsibilities.length

  return (
    <article className={s.root} aria-labelledby="rahkar-title">
      <div className={s.label}>
        <span className={`${s.tape} ${s.tapeLeft}`} aria-hidden="true" />
        <span className={`${s.tape} ${s.tapeRight}`} aria-hidden="true" />
        <span className={s.stamp} aria-hidden="true">
          Shipped
        </span>

        <div className={s.address}>
          <div className={s.block}>
            <span className={s.small}>From</span>
            <h2 id="rahkar-title" className={s.title}>
              {job.company}
            </h2>
            <p className={s.line}>{job.location}</p>
          </div>
          <div className={s.block}>
            <span className={s.small}>To</span>
            <p className={s.role}>{job.position}</p>
            <p className={s.line}>{formatPeriod(job.start, job.end)}</p>
          </div>
        </div>

        <h3 className={s.small}>Packing list</h3>
        <ul className={s.checklist}>
          {job.responsibilities.map((r, i) => (
            <li
              key={r}
              className={s.item}
              style={{ '--at': (0.1 + (0.3 * i) / Math.max(count - 1, 1)).toFixed(3) } as CSSProperties}
            >
              <span className={s.box} aria-hidden="true" />
              {r}
            </li>
          ))}
        </ul>

        <div className={s.foot}>
          <span className={s.barcode} aria-hidden="true" />
          {sample && (
            <a className={s.tag} href={sample.url} target="_blank" rel="noreferrer">
              <span className={s.hole} aria-hidden="true" />
              {sample.text}
            </a>
          )}
        </div>
      </div>
    </article>
  )
}
