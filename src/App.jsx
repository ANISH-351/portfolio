import { useEffect, useRef, useState } from 'react'
import { ScrollTrigger } from './lib/gsap'
import { destroySmoothScroll, getLenis, setupSmoothScroll } from './lib/smoothScroll'
import { scrollStore } from './lib/scrollStore'
import usePrefersReducedMotion from './hooks/usePrefersReducedMotion'
import ThemeProvider from './theme/ThemeProvider'
import CustomCursor from './components/CustomCursor'
import Preloader from './components/Preloader'
import NeonProgress from './components/NeonProgress'
import AstronautTraveler from './components/AstronautTraveler'
import Navbar from './components/Navbar'
import Hero from './components/Hero'
import About from './components/About'
import Skills from './components/Skills'
import Experience from './components/Experience'
import Projects from './components/Projects'
import Education from './components/Education'
import Contact from './components/Contact'

/**
 * App — owns global concerns: Lenis smooth scroll, the page-load intro,
 * scroll-progress store for the WebGL scenes/fixed UI, the theme provider,
 * and the section stack.
 */
export default function App() {
  const reduced = usePrefersReducedMotion()
  const [ready, setReady] = useState(reduced)
  const started = useRef(false)

  /* Smooth scrolling (skipped when the user prefers reduced motion) */
  useEffect(() => {
    if (reduced) return undefined
    const lenis = setupSmoothScroll({})
    lenis?.stop() // hold scroll while the preloader plays
    return () => destroySmoothScroll()
  }, [reduced])

  /* Release scroll + re-measure once the intro is done */
  useEffect(() => {
    if (ready && !reduced && !started.current) {
      started.current = true
      getLenis()?.start()
    }
    if (ready) ScrollTrigger.refresh()
  }, [ready, reduced])

  /* Lock native page scroll while the curtain is up */
  useEffect(() => {
    document.body.style.overflow = ready ? '' : 'hidden'
    return () => {
      document.body.style.overflow = ''
    }
  }, [ready])

  /* Mirror overall scroll progress into the shared store + re-measure on load */
  useEffect(() => {
    const progressST = ScrollTrigger.create({
      start: 0,
      end: 'max',
      onUpdate: (self) => {
        scrollStore.progress = self.progress
      },
    })
    const onLoad = () => ScrollTrigger.refresh()
    window.addEventListener('load', onLoad)
    return () => {
      progressST.kill()
      window.removeEventListener('load', onLoad)
    }
  }, [])

  return (
    <ThemeProvider>
      <div className="relative min-h-screen text-ink">
        <CustomCursor />
        <div className="grain" aria-hidden="true" />

        {/* Fixed global layers */}
        <AstronautTraveler />
        <NeonProgress />

        {/* Page-load intro curtain */}
        {!reduced && !ready && <Preloader onDone={() => setReady(true)} />}

        <Navbar />

        <main>
          <Hero ready={ready} />
          <About />
          <Skills />
          <Experience />
          <Projects />
          <Education />
          <Contact />
        </main>
      </div>
    </ThemeProvider>
  )
}