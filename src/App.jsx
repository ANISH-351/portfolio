import { Component, Suspense, lazy, useCallback, useEffect, useLayoutEffect, useState } from 'react'
import { ScrollTrigger } from './lib/gsap'
import { initJourney } from './lib/journey'
import { loading } from './lib/loading'
import { canUseWebGL, detectTier } from './lib/quality'
import { destroySmoothScroll, getLenis, setupSmoothScroll } from './lib/smoothScroll'
import usePrefersReducedMotion from './hooks/usePrefersReducedMotion'
import CursorGlow from './components/ui/CursorGlow'
import JourneyHUD from './components/ui/JourneyHUD'
import Loader from './components/ui/Loader'
import Navbar from './components/ui/Navbar'
import Hero from './components/sections/Hero'
import About from './components/sections/About'
import Skills from './components/sections/Skills'
import Experience from './components/sections/Experience'
import Projects from './components/sections/Projects'
import Education from './components/sections/Education'
import Contact from './components/sections/Contact'
import Footer from './components/sections/Footer'

// three.js + the whole scene live in a separate chunk, loaded behind the loader.
const SpaceCanvas = lazy(() => import('./components/three/SpaceCanvas'))

/* If WebGL fails for any reason, keep the page working on the CSS backdrop. */
class CanvasBoundary extends Component {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  componentDidCatch(error) {
    console.error('3D scene disabled:', error)
    loading.finishAll()
  }

  render() {
    return this.state.failed ? null : this.props.children
  }
}

function useStartup() {
  const [env] = useState(() => {
    const tier = detectTier()
    const webgl = canUseWebGL()
    loading.register(['fonts', ...(webgl ? ['scene', 'model'] : [])])
    return { tier, webgl }
  })
  return env
}

/**
 * App — global concerns: device tier, loader, Lenis smooth scroll, the fixed
 * 3D canvas, the scroll-journey markers, and the section stack.
 */
export default function App() {
  const reduced = usePrefersReducedMotion()
  const { tier, webgl } = useStartup()
  const [revealed, setRevealed] = useState(false)
  const [loaderGone, setLoaderGone] = useState(false)

  useLayoutEffect(() => {
    document.documentElement.classList.toggle('fx-lite', tier !== 'high')
  }, [tier])

  /* Fonts are part of "ready" so headings don't reflow after the reveal. */
  useEffect(() => {
    const done = () => loading.done('fonts')
    if (document.fonts?.ready) document.fonts.ready.then(done, done)
    else done()
  }, [])

  /* Smooth scrolling (skipped for reduced motion), held until the reveal. */
  useEffect(() => {
    if (reduced) return undefined
    const lenis = setupSmoothScroll()
    if (!revealed) lenis.stop()
    return () => destroySmoothScroll()
    // `revealed` is read once at setup; releasing is handled below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduced])

  useEffect(() => {
    if (!revealed) return
    document.documentElement.classList.remove('is-loading')
    getLenis()?.start()
    ScrollTrigger.refresh()
  }, [revealed])

  /* Journey markers — created after every section (and its pins) mounted. */
  useEffect(() => initJourney(), [])

  useEffect(() => {
    const onLoad = () => ScrollTrigger.refresh()
    window.addEventListener('load', onLoad)
    return () => window.removeEventListener('load', onLoad)
  }, [])

  const onReveal = useCallback(() => setRevealed(true), [])
  const onExited = useCallback(() => setLoaderGone(true), [])

  return (
    <>
      <a href="#main" className="skip-link">
        Skip to content
      </a>

      <div className="space-bg" aria-hidden="true" />
      {webgl && (
        <div className={`canvas-layer ${revealed ? 'is-ready' : ''}`} aria-hidden="true">
          <CanvasBoundary>
            <Suspense fallback={null}>
              <SpaceCanvas tier={tier} reduced={reduced} />
            </Suspense>
          </CanvasBoundary>
        </div>
      )}

      <CursorGlow />
      <JourneyHUD />
      {!loaderGone && <Loader onReveal={onReveal} onExited={onExited} reduced={reduced} />}

      <Navbar />

      <main id="main" tabIndex={-1} className="relative z-10 outline-none">
        <Hero ready={revealed} />
        <About />
        <Skills />
        <Experience />
        <Projects />
        <Education />
        <Contact />
      </main>
      <Footer />
    </>
  )
}
