import type { CSSProperties } from 'react'
import { experienceById, formatPeriod } from '../../data/resume'
import s from './KasbotechPanel.module.css'

const year = (date: string | null) => (date ? (date.split(' ').pop() ?? date) : null)

/** Decorative candles for the header sparkline: [x, open, close, high, low] in a 96x32 box. */
const candles: [number, number, number, number, number][] = [
  [8, 26, 22, 28, 20],
  [20, 22, 24, 26, 19],
  [32, 23, 17, 25, 15],
  [44, 17, 19, 21, 14],
  [56, 18, 12, 20, 10],
  [68, 12, 14, 16, 9],
  [80, 13, 6, 15, 4],
]

export default function KasbotechPanel() {
  const job = experienceById('kasbotech')
  const product = job.product ?? job.company
  const links = job.links ?? []

  const tokens: { text: string; up: boolean }[] = [
    { text: product, up: true },
    { text: job.company, up: true },
    { text: year(job.start) ?? '', up: false },
    { text: year(job.end) ?? formatPeriod(job.start, job.end), up: true },
    { text: job.location, up: false },
  ].filter((t) => t.text)

  const tape = [...tokens, ...tokens]
  const count = job.highlights.length

  return (
    <article className={s.root} aria-labelledby="kasbotech-title">
      <div className={s.titleBar}>
        <span className={s.dots} aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
        <span className={s.product}>{product}</span>
        <span className={s.titleCompany}>{job.company}</span>
      </div>

      <div className={s.ticker} aria-hidden="true">
        <div className={s.tape}>
          {tape.map((t, i) => (
            <span key={i} className={s.token}>
              {t.text} <b className={t.up ? s.up : s.down}>{t.up ? '▲' : '▼'}</b>
            </span>
          ))}
        </div>
      </div>

      <div className={s.body}>
        <header className={s.head}>
          <div className="tagged">
            <h2 id="kasbotech-title" className={s.title}>
              {job.company}
            </h2>
            <p className={s.meta}>
              {job.position}
              <br />
              <span className={s.period}>{formatPeriod(job.start, job.end)}</span>
            </p>
          </div>
          <svg className={s.spark} viewBox="0 0 96 32" aria-hidden="true">
            <polyline
              className={s.sparkLine}
              points={candles.map(([x, , c]) => `${x},${c}`).join(' ')}
            />
            {candles.map(([x, o, c, h, l]) => {
              const up = c < o
              return (
                <g key={x} className={up ? s.candleUp : s.candleDown}>
                  <line x1={x} x2={x} y1={h} y2={l} />
                  <rect x={x - 2.5} y={Math.min(o, c)} width={5} height={Math.max(Math.abs(o - c), 1.5)} />
                </g>
              )
            })}
          </svg>
        </header>

        <h3 className={s.ordersLabel}>Orders</h3>
        <ol className={s.orders}>
          {job.highlights.map((r, i) => (
            <li
              key={r}
              className={s.order}
              style={{ '--at': (0.1 + (0.35 * i) / Math.max(count - 1, 1)).toFixed(3) } as CSSProperties}
            >
              <span className={s.buy} aria-hidden="true">
                Buy
              </span>
              <span className={s.orderText}>{r}</span>
              <span className={s.filled}>
                <span className={s.check} aria-hidden="true" />
                Filled
              </span>
            </li>
          ))}
        </ol>
      </div>

      {links.length > 0 && (
        <footer className={s.footer}>
          {links.map((l) => (
            <a key={l.url} className={s.button} href={l.url} target="_blank" rel="noreferrer">
              {l.text}
            </a>
          ))}
        </footer>
      )}
    </article>
  )
}
