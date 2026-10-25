# Zone panel contract

Each resume zone in the 3D journey has one DOM panel. Panels are real, accessible HTML
layered over a fixed WebGL canvas. Every panel uses a different physical metaphor from its
zone's industry, so no two look alike.

## Mounting and state

- Default export, no props. Live in `src/ui/panels/<Name>Panel.tsx` with a sibling
  `<Name>Panel.module.css` (CSS Modules). No styled-components, no new npm packages.
- Rendered as the only child of a container `div[data-zone="<id>"][data-visible="true|false"]`
  (see `src/ui/Journey.tsx` and `Journey.module.css`). The container is `position: sticky`,
  100svh tall, `display: grid`, with top padding that clears the fixed HUD (~84-120px) and a
  side gutter (`var(--gutter)`; 16px on phones).
- `data-visible` flips when the reader enters or leaves the zone's reading window. Animate
  enter and exit from it in CSS, for example
  `[data-visible='false'] > .root { opacity: 0; transform: …; visibility: hidden; transition: …, visibility 0s linear .45s }`
  and the visible state with `visibility: visible` and no delay. The shared fallback in
  `Journey.module.css` sets `visibility: hidden` on hidden children, so give your own
  transition on `.root`.
- The container also carries `--local` (0..1 progress through the zone, updated every frame).
  Use it for progress-linked reveals with pure CSS, e.g.
  `opacity: clamp(0, (var(--local) - var(--at)) * 12, 1)` with a per-item `--at`.
- Never call setState per frame. If you need per-frame values, use
  `onFrame` from `src/world/conductor/conductor.ts` and write styles directly.

## Layout

- The 3D world plays in the lower ~45% of the viewport and the character walks there. A panel
  must sit in the upper ~55% on desktop and must not exceed ~520px wide. Choose placement
  (left, right or top-center) per the brief.
- At max-width 760px the panel becomes a bottom sheet: full width, max-height 46svh, its own
  `overflow-y: auto`, anchored to the bottom (the container already uses `align-content: end`
  there). The character is in the top half on phones.
- Responsive down to 360px, with no horizontal scroll.

## Content

- All text comes from `src/data/resume.ts`: `resume`, `experienceById(id)`, `formatPeriod(start, end)`,
  `resume.skills`, `resume.education`, `resume.contact`, `resume.cvUrl`. Do not hardcode resume
  facts. Short decorative labels that are part of the metaphor (e.g. "APPROVED", "Flight log")
  are fine.
- Job panels list `job.highlights` (a few lines readable at a glance), not `job.responsibilities`;
  the full bullets are for the plain resume and the PDF.
- On the docked layout a job's panel sits under its name tag (`src/ui/JobTag.tsx`), which shows
  the company, role and dates. Give the panel's own copies of those the global `tagged` class so
  they are kept for screen readers only there, and cap the sheet with
  `max-height: var(--sheet, 46svh)` so tag and panel together keep the usual height.
- Semantics: `<article>` root with an `h2` (company or section name), real lists for bullets,
  real `<a>` links (external links get `target="_blank" rel="noreferrer"`), dates in `<time>`
  where it is natural. Decorative graphics are `aria-hidden`.

## Design tokens (from `src/styles/tokens.css`)

- Colors: `--chalk --paper --ink --ink-soft --ink-muted --denim --denim-deep --denim-light --denim-mist --sun`.
  Each panel may define its own zone accents locally as CSS custom properties on `.root`.
- Fonts: `--font-display` (Bricolage Grotesque, variable), `--font-body` (Atkinson Hyperlegible
  Next), `--font-hand` (Caveat, handwriting), `--font-mono` (Space Mono). Use mono only where the
  metaphor is genuinely printed or typed (receipts, terminals, labels).
- Scale: `--step--1 … --step-5`. Line weight `--line` (2.5px) for ink outlines, which ties the
  panels to the outlined 3D world. Radii `--radius-s/m/l`. Easing `--ease-out`, `--ease-spring`.

## Do not

These are the generic tells we are avoiding:
- tracked ALL-CAPS eyebrow labels above headings;
- middle-dot meta strings ("A · B · C");
- "→" appended to links or buttons;
- gradient washes;
- identical soft-shadow cards;
- accenting one word of a heading in a different color;
- numbered "01 / 02" markers on things that are not a sequence.

Instead:
- Copy is plain, sentence case, and active voice.
- Respect `prefers-reduced-motion`: no transform or keyframe motion, just opacity.
- Visible keyboard focus is global. Don't remove outlines.

## Verify

`npx tsc -p tsconfig.app.json --noEmit` must show no errors in your files.
