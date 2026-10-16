import type { CSSProperties } from 'react'
import { resume } from '../../data/resume'
import s from './EducationPanel.module.css'

// The doodled cap shows the year of the degree still in progress, read from the data.
const expectedYear =
  resume.education.map((e) => /expected/i.test(e.end) && e.end.match(/\b(\d{4})\b/)?.[1]).find(Boolean) || '?'

const writeAt = [0.1, 0.32]

function CapDoodle({ label }: { label: string }) {
  return (
    <svg className={s.cap} viewBox="0 0 120 96" aria-hidden="true" focusable="false">
      <path d="M8 34 L60 12 L112 34 L60 56 Z" />
      <path d="M30 44 V66 C30 74 90 74 90 66 V44" />
      <path d="M112 34 V58" />
      <path d="M108 58 Q112 70 116 58" />
      <text x="60" y="92" textAnchor="middle">
        {label}
      </text>
    </svg>
  )
}

function StarSticker() {
  return (
    <svg className={s.star} viewBox="0 0 40 40" aria-hidden="true" focusable="false">
      <path d="M20 3 L25 15 L38 15.5 L28 24 L31.5 37 L20 29.5 L8.5 37 L12 24 L2 15.5 L15 15 Z" />
    </svg>
  )
}

export default function EducationPanel() {
  return (
    <article className={s.root} aria-labelledby="education-title">
      <div className={s.page}>
        <CapDoodle label={expectedYear} />
        <h2 id="education-title" className={s.title}>
          Education
        </h2>
        <ol className={s.entries}>
          {resume.education.map((e, i) => (
            <li
              key={e.id}
              className={s.entry}
              style={{ '--at': writeAt[i] ?? 0.32 + i * 0.12 } as CSSProperties}
            >
              <h3 className={s.institution}>{e.institution}</h3>
              <p className={s.degree}>{e.degree}</p>
              <p className={s.period}>
                {e.start} – {e.end}
              </p>
              <p className={s.location}>{e.location}</p>
              {e.note && (
                <p className={s.note}>
                  <StarSticker />
                  <span>{e.note}</span>
                </p>
              )}
            </li>
          ))}
        </ol>
      </div>
    </article>
  )
}
