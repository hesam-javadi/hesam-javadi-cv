import type { CSSProperties } from 'react'
import { experienceById } from '../../data/resume'
import s from './PasargadPanel.module.css'

/** "June 2026" -> "2026-06" for a machine-readable <time>. */
const monthISO = (label: string) => {
  const d = new Date(`1 ${label}`)
  return Number.isNaN(d.getTime()) ? undefined : `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
}

/** Pasargad: a thermal payment receipt printed from a POS terminal slot. */
export default function PasargadPanel() {
  const job = experienceById('pasargad')
  const items = job.highlights
  const at = (i: number) => (items.length > 1 ? 0.12 + (i * 0.28) / (items.length - 1) : 0.12)

  return (
    <article className={s.root} aria-labelledby="pasargad-title">
      <div className={s.slot} aria-hidden="true">
        <span className={s.led} />
        <span className={s.slit} />
      </div>

      <div className={s.window}>
        <div className={s.strip}>
          <div className={s.paper}>
            <header className={`${s.header} tagged`}>
              <h2 id="pasargad-title" className={s.merchant}>
                {job.company}
              </h2>
              <p className={s.meta}>
                <span>{job.location}</span>
                {job.mode && <span>{job.mode}</span>}
              </p>
              <p className={s.position}>{job.position}</p>
            </header>

            <hr className={`${s.rule} tagged`} />

            {job.product && (
              <p className={`${s.row} ${s.product}`}>
                <span>Product</span>
                <span className={s.value}>{job.product}</span>
              </p>
            )}

            <ul className={s.items}>
              {items.map((r, i) => (
                <li key={r} className={s.item} style={{ '--at': at(i) } as CSSProperties}>
                  <span className={s.qty} aria-hidden="true">
                    x1
                  </span>
                  <span>{r}</span>
                </li>
              ))}
            </ul>

            <hr className={s.rule} />

            <dl className={s.totals}>
              <div className={s.total}>
                <dt>Status</dt>
                <dd>{job.end === null ? 'Active' : 'Closed'}</dd>
              </div>
              <div className={`${s.row} tagged`}>
                <dt>Since</dt>
                <dd>
                  <time dateTime={monthISO(job.start)}>{job.start}</time>
                </dd>
              </div>
            </dl>

            <div className={s.barcode} aria-hidden="true" />

            <span className={s.stamp} aria-hidden="true">
              APPROVED
            </span>
          </div>
        </div>
      </div>
    </article>
  )
}
