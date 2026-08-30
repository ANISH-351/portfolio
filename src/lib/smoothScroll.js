import Lenis from 'lenis'
import 'lenis/dist/lenis.css'
import gsap from './gsap'
import { ScrollTrigger } from './gsap'
import { scrollStore } from './scrollStore'

// Module-level singletons so Navbar / Hero can trigger smooth jumps anywhere.
let lenis = null
let rafCallback = null

/**
 * Creates the Lenis smooth-scroll instance and wires it into GSAP's
 * ticker + ScrollTrigger so scrub/pins stay perfectly in sync.
 */
export function setupSmoothScroll({ reducedMotion = false } = {}) {
  if (reducedMotion || lenis) return null

  const instance = new Lenis({
    duration: 1.15,
    easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
    smoothWheel: true,
    touchMultiplier: 1.6,
  })
  lenis = instance

  // Keep ScrollTrigger in sync with Lenis' virtual scroll.
  instance.on('scroll', ScrollTrigger.update)

  // Mirror velocity + direction into the shared store so fixed UI layers
  // (scroll companion, progress bar) can react without extra listeners.
  instance.on('scroll', () => {
    scrollStore.velocity = instance?.velocity ?? 0
    scrollStore.direction = instance?.direction ?? 0
  })

  // Note: raf closes over the local `instance`, never the mutable
  // module variable — surviving this callback is crash-proof.
  const raf = (time) => instance.raf(time * 1000)
  rafCallback = raf
  gsap.ticker.add(raf)
  gsap.ticker.lagSmoothing(0)

  return instance
}

export function destroySmoothScroll() {
  // MUST remove the ticker callback or it keeps firing against a dead/null
  // instance every frame (the "null.raf" crash).
  if (rafCallback) {
    gsap.ticker.remove(rafCallback)
    rafCallback = null
  }
  if (lenis) {
    lenis.destroy()
    lenis = null
  }
}

export function getLenis() {
  return lenis
}

/**
 * Smoothly scroll to an element/selector, or jump natively when
 * smooth scrolling is disabled (reduced motion / small screens).
 */
export function scrollToSection(target, offset = 0) {
  const el = typeof target === 'string' ? document.querySelector(target) : target
  if (!el) return
  if (lenis) {
    lenis.scrollTo(el, { offset, duration: 1.3 })
  } else {
    el.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }
}