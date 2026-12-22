import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import Journey from './ui/Journey'
import Hud from './ui/Hud'
import PlainResume from './ui/PlainResume'
import ClickBurst from './ui/ClickBurst'
import { deviceProfile } from './world/device'
import WalkHint from './ui/WalkHint'
import TouchControls from './ui/TouchControls'
import StageBoundary from './ui/StageBoundary'
import ActionButton from './ui/ActionButton'

const Stage = lazy(() => import('./world/Stage'))

const hasWebGL = () => deviceProfile().webgl

const Lab = import.meta.env.DEV ? lazy(() => import('./world/Lab')) : null

export default function App() {
  if (Lab && window.location.hash.startsWith('#lab')) {
    return (
      <Suspense fallback={null}>
        <Lab />
      </Suspense>
    )
  }
  return <Site />
}

function Site() {
  const [webgl, setWebgl] = useState(hasWebGL)
  // No WebGL, a #resume link, or a reduced-motion preference all start on the plain resume;
  // the 3D journey stays one click away.
  const [plain, setPlain] = useState(
    () => !webgl || window.location.hash === '#resume' || window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  )

  const [broken, setBroken] = useState(false)
  /** Closed from the keyboard: put the focus back on the button that opens the plain resume. */
  const refocus = useRef(false)
  useEffect(() => {
    if (plain || !refocus.current) return
    refocus.current = false
    document.querySelector<HTMLElement>('[data-opens-plain]')?.focus()
  }, [plain])

  useEffect(() => {
    document.body.dataset.plain = String(plain)
    if (plain) window.history.replaceState(null, '', '#resume')
    else if (window.location.hash === '#resume') window.history.replaceState(null, '', window.location.pathname + window.location.search)
  }, [plain])

  return (
    <>
      <a className="skip-link" href="#resume" onClick={() => setPlain(true)}>
        Skip to the plain resume
      </a>
      {webgl && !plain && (
        <StageBoundary
          onFail={() => {
            setWebgl(false)
            setBroken(true)
            setPlain(true)
          }}
        >
          <Suspense fallback={null}>
            <Stage />
          </Suspense>
        </StageBoundary>
      )}
      <Hud onOpenPlain={() => setPlain(true)} hidden={plain} />
      {!plain && <ClickBurst />}
      <Journey inert={plain} />
      {webgl && !plain && (
        <>
          <WalkHint />
          <TouchControls />
          <ActionButton />
        </>
      )}
      {plain && <PlainResume 
          notice={broken ? 'The 3D journey stopped working on this device, so here is the full resume. Reload the page to try it again.' : undefined}
          onClose={
            webgl
              ? (byKeyboard) => {
                  refocus.current = byKeyboard
                  setPlain(false)
                }
              : undefined
          }
        />}
    </>
  )
}
