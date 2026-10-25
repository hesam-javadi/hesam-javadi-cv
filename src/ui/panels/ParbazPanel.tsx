import type { CSSProperties } from 'react'
import { experienceById, formatPeriod } from '../../data/resume'
import s from './ParbazPanel.module.css'

/** A hand-drawn paraglider: crescent canopy, suspension lines, tiny pilot. */
function Wing() {
  return (
    <svg className={s.wing} viewBox="0 0 88 72" aria-hidden="true" focusable="false">
      <g fill="none" stroke="var(--ink)" strokeWidth="1.4" strokeLinecap="round">
        <path d="M12 24 L41 55" />
        <path d="M26 15 L42 55" />
        <path d="M44 12 L44 55" />
        <path d="M62 15 L46 55" />
        <path d="M76 24 L47 55" />
      </g>
      <path
        d="M6 25 C 18 4, 70 4, 82 25 C 74 19, 58 15, 44 15 C 30 15, 14 19, 6 25 Z"
        fill="var(--coral)"
        stroke="var(--ink)"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      <path d="M26 11 L 28 17 M44 8 L44 15 M62 11 L60 17" stroke="var(--ink)" strokeWidth="1.4" strokeLinecap="round" />
      <circle cx="44" cy="58" r="3" fill="var(--paper)" stroke="var(--ink)" strokeWidth="1.6" />
      <path d="M41 61 L 44 68 L 47 61" fill="var(--teal)" stroke="var(--ink)" strokeWidth="1.6" strokeLinejoin="round" />
    </svg>
  )
}

/** Parbaz: a paragliding pilot's flight logbook, open to a page. */
export default function ParbazPanel() {
  const job = experienceById('parbaz')
  const rows = job.highlights
  const at = (i: number) => (rows.length > 1 ? 0.1 + (i * 0.35) / (rows.length - 1) : 0.1)

  return (
    <article className={s.root} aria-labelledby="parbaz-title">
      <div className={s.page}>
        <header className={s.header}>
          <p className={s.label}>Flight log</p>
          <h2 id="parbaz-title" className={`${s.company} tagged`}>
            {job.company}
          </h2>
          <p className={`${s.line} tagged`}>{job.position}</p>
          <p className={`${s.line} tagged`}>{formatPeriod(job.start, job.end)}</p>
          <Wing />
        </header>

        <div className={s.log}>
          <table className={s.table}>
            <caption className="visually-hidden">
              {job.position} at {job.company}, {formatPeriod(job.start, job.end)}
            </caption>
            <thead>
              <tr>
                <th scope="col" className={s.num}>
                  #
                </th>
                <th scope="col">Entry</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={r} className={s.row} style={{ '--at': at(i) } as CSSProperties}>
                  <td className={s.num}>
                    <span className={s.ink}>{i + 1}</span>
                  </td>
                  <td>
                    <span className={s.ink}>{r}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {job.end && (
          <footer className={s.foot}>
            <div className={s.stamp} aria-hidden="true">
              <span className={s.stampTitle}>Launch OK</span>
              <span className={s.stampDate}>{job.end}</span>
            </div>
          </footer>
        )}
      </div>
    </article>
  )
}
