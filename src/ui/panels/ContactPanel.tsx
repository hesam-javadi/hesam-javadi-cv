import { useEffect, useRef, useState } from 'react'
import { resume } from '../../data/resume'
import { teleportTo } from '../../world/conductor/conductor'
import { useCoins, useCoinTotal } from '../../world/coins'
import s from './ContactPanel.module.css'

export default function ContactPanel() {
  const { email, phone, linkedin, github } = resume.contact
  const [copied, setCopied] = useState(false)
  const [announce, setAnnounce] = useState('')
  const coins = useCoins()
  const total = useCoinTotal()
  const emailRef = useRef<HTMLAnchorElement>(null)
  const timer = useRef<number | undefined>(undefined)

  useEffect(() => () => window.clearTimeout(timer.current), [])

  const flash = (message: string, done: boolean) => {
    setCopied(done)
    setAnnounce(message)
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => {
      setCopied(false)
      setAnnounce('')
    }, 2000)
  }

  const selectEmail = () => {
    const el = emailRef.current
    const sel = window.getSelection()
    if (!el || !sel) return
    const range = document.createRange()
    range.selectNodeContents(el)
    sel.removeAllRanges()
    sel.addRange(range)
  }

  const copyEmail = async () => {
    try {
      if (!navigator.clipboard?.writeText) throw new Error('Clipboard unavailable')
      await navigator.clipboard.writeText(email)
      flash('Email copied to the clipboard', true)
    } catch {
      selectEmail()
      flash('Email selected. Press Control or Command plus C to copy it.', false)
    }
  }

  return (
    <article className={s.root} aria-labelledby="contact-title">
      <div className={s.flag} aria-hidden="true" />
      <div className={s.body}>
        <h2 id="contact-title" className={s.title}>
          Let's build something
        </h2>
        <p className={s.lead}>Have a backend to build or a team to join? Send {resume.firstName} a message.</p>

        {coins > 0 && total > 0 && (
          <p className={s.run}>
            <span className={s.coin} aria-hidden="true" />
            {coins >= total ? `You found all ${total} coins on the way here.` : `You found ${coins} of ${total} coins on the way here.`}
          </p>
        )}

        <div className={s.emailRow}>
          <button type="button" className={s.btn} onClick={copyEmail}>
            {copied ? 'Email copied' : 'Copy email'}
          </button>
          <a ref={emailRef} className={s.email} href={`mailto:${email}`}>
            {email}
          </a>
        </div>
        <p className={s.srOnly} aria-live="polite">
          {announce}
        </p>

        <ul className={s.links}>
          <li>
            <a className={s.chip} href={linkedin} target="_blank" rel="noreferrer">
              LinkedIn
            </a>
          </li>
          <li>
            <a className={s.chip} href={github} target="_blank" rel="noreferrer">
              GitHub
            </a>
          </li>
          <li>
            <a className={s.chip} href={`tel:${phone.replace(/\s+/g, '')}`}>
              {phone}
            </a>
          </li>
        </ul>

        <div className={s.actions}>
          <a className={`${s.btn} ${s.primary}`} href={resume.cvUrl} download>
            Download CV
          </a>
          <button type="button" className={s.btn} onClick={() => teleportTo(0)}>
            Play again
          </button>
        </div>
      </div>
    </article>
  )
}
