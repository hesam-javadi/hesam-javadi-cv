# hesamjavadi.ir

Hesam Javadi's resume, built as a 3D journey. A hand-modeled, cel-shaded version of Hesam
stands on his name; press "Start the journey" and he stretches toward the bottom of the page,
then shrinks and falls into a side-scrolling world. Each job has its own zone, outfit and
transition. Hold → to walk and ← to walk back (scrolling and swiping do the same; touch screens
get on-screen buttons). A and D walk too, and ↑ or W hops. Space uses whatever is in reach, or makes him hop. He always walks at the same speed and stops as soon as you let go. He
reacts to your pointer and your clicks.

React 19, Vite 8, TypeScript, React Three Fiber, drei. Deployed to GitHub Pages from `main`.

Built to run on old phones and laptops too: zones are built once and only the nearby ones are
in the live scene, boxes and materials are shared, outlines use a handful of shared materials,
and a quality governor trades resolution (then prop outlines) for frame rate and gives it back
when the device has room. Devices without WebGL2 get the plain resume.

## Run it

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # type-check + production build into dist/
npm run lint
```

Node 22 (Vite 8 needs 20.19+ or 22.12+).

## Editing the resume

All resume content lives in **`src/data/resume.ts`**. The themed panels, the 3D zones, the
plain resume view and the PDF all read from it.

After changing it, regenerate the downloadable PDF (needs Python with `reportlab`):

```bash
npm run resume:pdf  # writes public/assets/Hesam Javadi Resume.pdf
```

## How it fits together

| Area | Where | What it does |
|---|---|---|
| Journey ledger | `src/world/conductor/timeline.ts` | Zones, transitions, walking paths, camera framing, outfits, story lengths |
| Conductor | `src/world/conductor/conductor.ts` | Arrow keys, wheel, swipes and on-screen buttons to fixed-speed progress; Start; teleports |
| Director | `src/world/director.ts` | Turns progress into the character's performance and the camera framing each frame |
| Character | `src/world/character/` | Procedural model, outfits and accessories, pose clips, face, pointer reactions |
| Events | `src/world/events.ts`, `announcer.ts` | Everything that happens, announced once, for sound and effects |
| Actions | `src/world/actions.ts`, `src/ui/ActionButton.tsx` | One optional button (Space, or on screen) for using things; areas register what they offer |
| Visit | `src/world/visit.ts` | What the visitor did on this trip, kept in the page only |
| Zones | `src/world/zones/` | One world per resume section |
| Transitions | `src/world/transitions/` | One choreography and its set pieces per zone change |
| DOM panels | `src/ui/panels/` | One themed panel per zone; see `PANELS.md` for the contract |
| Search engines | `index.html`, `scripts/static-html.ts`, `public/robots.txt`, `public/sitemap.xml` | Title and share tags; the resume text and Schema.org data written into the page at build time |
| Plain resume | `src/ui/PlainResume.tsx` | Accessible fallback for reduced motion, no WebGL, or `#resume` |

Visitors who prefer reduced motion, or whose browser lacks WebGL, start on the plain resume.

## Dev tools

These only exist in `npm run dev`:

- `/?u=12.5` freezes the journey at a story position for inspection; `__setU(12.5)` moves there from the console.
- `/#lab?outfit=paraglider&yaw=30&expr=smile` opens the character lab.
- `/#lab?lineup` shows all outfits side by side.
