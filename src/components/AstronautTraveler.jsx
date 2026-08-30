import { Component, Suspense, lazy, useEffect, useMemo, useState } from 'react'
import gsap from '../lib/gsap'
import useIsDesktop from '../hooks/useIsDesktop'
import usePrefersReducedMotion from '../hooks/usePrefersReducedMotion'

const AstronautScene = lazy(() => import('./three/AstronautScene'))

/* Error boundary isolating the astronaut scene: if anything inside the R3F
   canvas ever throws, we hide just this wrapper instead of letting React
   unmount (and destabilise GSAP contexts across) the whole page. */
class AstronautBoundary extends Component {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  render() {
    return this.state.failed ? null : this.props.children
  }
}

/* Generate a subtle field of static stars as a single box-shadow so the
   mobile/static fallback is one DOM node + a couple of accents — cheap. */
function makeStarField(count) {
  const white = []
  const accent = []
  for (let i = 0; i < count; i += 1) {
    const x = (Math.random() * 100).toFixed(2)
    const y = (Math.random() * 100).toFixed(2)
    const r = Math.random()
    const entry = `${x}vw ${y}vh 0 ${r > 0.85 ? '1.2px' : '0 0'} rgba(255,255,255,${(0.2 + r * 0.5).toFixed(2)})`
    if (i % 9 === 0) accent.push(`${x}vw ${y}vh 0 0 rgba(0,229,255,${(0.25 + r * 0.5).toFixed(2)})`)
    else white.push(entry)
  }
  return { white: white.join(', '), accent: accent.join(', ') }
}

/**
 * AstronautTraveler — the single floating 3D element for the whole page.
 * Mounted once as a fixed, viewport-height layer that sits above the page
 * background but behind section content (content is z-[2]+), so the
 * astronaut + starfield drift past the About→Contact sections as you scroll.
 *
 * Performance: the heavy R3F canvas + GLB are lazy-loaded and only mounted /
 * running while the About→bottom journey is on screen. Mobile + reduced
 * motion get a lightweight static CSS starfield (documented simplification).
 */
export default function AstronautTraveler() {
  const isDesktop = useIsDesktop('(min-width: 1024px) and (pointer: fine)')
  const reduced = usePrefersReducedMotion()

  /* Journey "active" — true only once the About section has reached the top
     of the viewport (i.e. the Hero has fully scrolled past), false again at
     the bottom. Using `top top` (not `top bottom`) keeps the layer, and thus
     the astronaut + starfield, completely out of the Hero. */
  const [active, setActive] = useState(false)

  useEffect(() => {
    if (typeof document === 'undefined') return undefined
    const about = () => document.querySelector('#about')
    if (!about()) return undefined

    const st = gsap.timeline({
      scrollTrigger: {
        trigger: about(),
        start: 'top top',
        end: 'max',
        onToggle: (self) => setActive(self.isActive),
      },
    })
    return () => st.scrollTrigger?.kill()
  }, [])

  const stars = useMemo(() => makeStarField(reduced ? 40 : 90), [reduced])

  /* Mount the GL canvas only on capable devices, once in range. */
  const mounted = isDesktop && !reduced && active

  return (
    <div
      className="astro-layer pointer-events-none fixed inset-0 z-[1]"
      style={{ opacity: active ? 1 : 0, transition: 'opacity 0.9s ease' }}
      aria-hidden="true"
    >
      {/* Static starfield — always present on the journey (deep layers). */}
      <div
        className={`astro-stars will-change-transform ${reduced ? '' : 'astro-drift'}`}
        style={{
          boxShadow: stars.white,
        }}
      />
      <div
        className={`astro-stars astro-accent ${reduced ? '' : 'astro-twinkle'}`}
        style={{
          boxShadow: stars.accent,
          opacity: 0.8,
        }}
      />

      {/* The travelling astronaut (desktop, in range). */}
      {mounted && (
        <div className="astro-canvas absolute inset-0">
          <AstronautBoundary>
            <Suspense fallback={null}>
              <AstronautScene active={active} />
            </Suspense>
          </AstronautBoundary>
        </div>
      )}
    </div>
  )
}
