import { lazy, Suspense, useEffect, useState } from 'react'
import Journey from './ui/Journey'
import Hud from './ui/Hud'
import PlainResume from './ui/PlainResume'
import ClickBurst from './ui/ClickBurst'
import WalkHint from './ui/WalkHint'
import TouchControls from './ui/TouchControls'

const Stage = lazy(() => import('./world/Stage'))

function hasWebGL() {
  try {
    const canvas = document.createElement('canvas')
    return !!(canvas.getContext('webgl2') || canvas.getContext('webgl'))
  } catch {
    return false
  }
}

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
  const [webgl] = useState(hasWebGL)
  // No WebGL, a #resume link, or a reduced-motion preference all start on the plain resume;
  // the 3D journey stays one click away.
  const [plain, setPlain] = useState(
    () => !webgl || window.location.hash === '#resume' || window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  )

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
        <Suspense fallback={null}>
          <Stage />
        </Suspense>
      )}
      <Hud onOpenPlain={() => setPlain(true)} hidden={plain} />
      {!plain && <ClickBurst />}
      <Journey inert={plain} />
      {webgl && !plain && (
        <>
          <WalkHint />
          <TouchControls />
        </>
      )}
      {plain && <PlainResume onClose={webgl ? () => setPlain(false) : undefined} />}
    </>
  )
}
