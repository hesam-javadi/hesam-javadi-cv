import { useEffect, useId, useRef } from 'react'
import { resume, formatPeriod } from '../data/resume'
import styles from './PlainResume.module.css'

const bareUrl = (url: string) => url.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '')

export default function PlainResume({ onClose, notice }: { onClose?: (byKeyboard: boolean) => void; notice?: string }) {
  const headingId = useId()
  const headingRef = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    headingRef.current?.focus({ preventScroll: true })
  }, [])

  useEffect(() => {
    if (!onClose) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose(true)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const { contact } = resume

  return (
    <div className={styles.overlay} role="dialog" aria-modal="true" aria-labelledby={headingId}>
      {onClose && (
        <div className={styles.bar}>
          <button type="button" className={styles.back} onClick={(e) => onClose(e.detail === 0)}>
            Back to the 3D journey
          </button>
        </div>
      )}

      {notice && (
        <p className={styles.bar} role="status">
          {notice}
        </p>
      )}

      <article className={styles.sheet}>
        <header className={styles.header}>
          <h1 id={headingId} ref={headingRef} tabIndex={-1} className={styles.name}>
            {resume.name}
          </h1>
          <p className={styles.nameFa} lang="fa" dir="rtl">
            {resume.nameFa}
          </p>
          <p className={styles.role}>
            <span>{resume.title}</span>, <span>{resume.location}</span>
          </p>
          <ul className={styles.contact}>
            <li>
              <a href={`mailto:${contact.email}`}>{contact.email}</a>
            </li>
            <li>
              <a href={`tel:${contact.phone.replace(/\s+/g, '')}`}>{contact.phone}</a>
            </li>
            <li>
              <a href={contact.linkedin} target="_blank" rel="noreferrer">
                LinkedIn
              </a>
            </li>
            <li>
              <a href={contact.github} target="_blank" rel="noreferrer">
                GitHub
              </a>
            </li>
            <li>
              <a href={contact.website} target="_blank" rel="noreferrer">
                {bareUrl(contact.website)}
              </a>
            </li>
          </ul>
          <a className={styles.download} href={resume.cvUrl} download>
            Download CV
          </a>
        </header>

        <section className={styles.section} aria-labelledby={`${headingId}-summary`}>
          <h2 id={`${headingId}-summary`} className={styles.sectionTitle}>
            Summary
          </h2>
          <p className={styles.summary}>{resume.summary}</p>
          <p className={styles.identityFa} lang="fa" dir="rtl">
            {resume.identity.fa}
          </p>
        </section>

        <section className={styles.section} aria-labelledby={`${headingId}-experience`}>
          <h2 id={`${headingId}-experience`} className={styles.sectionTitle}>
            Experience
          </h2>
          <div className={styles.entries}>
            {resume.experiences.map((job) => (
              <div key={job.id} className={styles.entry}>
                <div className={styles.head}>
                  <h3 className={styles.entryTitle}>{job.company}</h3>
                  <p className={styles.sub}>
                    <span className={styles.strong}>{job.position}</span>
                  </p>
                  <p className={styles.where}>
                    <span>{job.location}</span>
                    {job.mode && <span>, {job.mode}</span>}
                  </p>
                  {job.product && <p className={styles.where}>Product: {job.product}</p>}
                </div>
                <p className={styles.dates}>{formatPeriod(job.start, job.end)}</p>
                <div className={styles.body}>
                  <ul className={styles.list}>
                    {job.responsibilities.map((line) => (
                      <li key={line}>{line}</li>
                    ))}
                  </ul>
                  {job.links && job.links.length > 0 && (
                    <ul className={styles.links}>
                      {job.links.map((link) => (
                        <li key={link.url}>
                          <a href={link.url} target="_blank" rel="noreferrer">
                            {link.text}
                          </a>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className={styles.section} aria-labelledby={`${headingId}-skills`}>
          <h2 id={`${headingId}-skills`} className={styles.sectionTitle}>
            Skills
          </h2>
          <div className={styles.skillGroups}>
            {resume.skills.map((group) => (
              <div key={group.category} className={styles.skillGroup}>
                <h3 className={styles.skillTitle}>{group.category}</h3>
                <ul className={styles.skillList}>
                  {group.skills.map((skill) => (
                    <li key={skill.name}>{skill.name}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>

        <section className={styles.section} aria-labelledby={`${headingId}-education`}>
          <h2 id={`${headingId}-education`} className={styles.sectionTitle}>
            Education
          </h2>
          <div className={styles.entries}>
            {resume.education.map((school) => (
              <div key={school.id} className={styles.entry}>
                <div className={styles.head}>
                  <h3 className={styles.entryTitle}>{school.institution}</h3>
                  <p className={styles.sub}>
                    <span className={styles.strong}>{school.degree}</span>
                  </p>
                  <p className={styles.where}>{school.location}</p>
                  {school.note && <p className={styles.where}>{school.note}</p>}
                </div>
                <p className={styles.dates}>{`${school.start} – ${school.end}`}</p>
              </div>
            ))}
          </div>
        </section>
      </article>
    </div>
  )
}
