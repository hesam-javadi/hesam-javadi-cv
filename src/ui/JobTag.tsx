import { experienceById, formatPeriod, resume, type Experience } from '../data/resume'
import s from './JobTag.module.css'

/**
 * A name tag above a job's panel on phones and portrait screens, where the top menu is gone:
 * which job this is, where it sits among the four, and when. The panel keeps the same facts
 * as its heading for screen readers, so the tag itself is decorative.
 */
export default function JobTag({ id }: { id: Experience['id'] }) {
  const job = experienceById(id)
  const index = resume.experiences.findIndex((e) => e.id === id)
  return (
    <div className={s.tag} data-job={id} aria-hidden="true">
      <p className={s.step}>
        <span className={s.pips}>
          {resume.experiences.map((e, i) => (
            <i key={e.id} data-state={i < index ? 'done' : i === index ? 'current' : 'ahead'} />
          ))}
        </span>
        <span>
          Job {index + 1} of {resume.experiences.length}
        </span>
        <span className={s.period}>{formatPeriod(job.start, job.end)}</span>
      </p>
      <p className={s.company}>{job.company}</p>
      <p className={s.role}>{job.position}</p>
    </div>
  )
}
