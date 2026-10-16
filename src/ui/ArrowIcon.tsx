/** A bold arrow drawn as SVG (font arrows render inconsistently across the site's typefaces). */
export default function ArrowIcon({ dir, className }: { dir: 1 | -1; className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      width="1em"
      height="1em"
      aria-hidden="true"
      focusable="false"
      style={dir < 0 ? { transform: 'scaleX(-1)' } : undefined}
    >
      <path
        d="M4 12h15M13 5.5 19.5 12 13 18.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}
