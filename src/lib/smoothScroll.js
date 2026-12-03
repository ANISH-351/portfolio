import Lenis from 'lenis'
import 'lenis/dist/lenis.css'
import gsap, { ScrollTrigger } from './gsap'

// Module-level singleton so the navbar / buttons can trigger smooth jumps.
let lenis = null
let rafCallback = null

/**
 * Creates the Lenis instance and drives it from GSAP's ticker so ScrollTrigger
 * scrubs and pins stay perfectly in sync with the smoothed scroll.
 */
export function setupSmoothScroll() {
  if (lenis) return lenis

  const instance = new Lenis({
    duration: 1.15,
    easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
    smoothWheel: true,
  })
  lenis = instance

  instance.on('scroll', ScrollTrigger.update)

  // Close over the local instance — never the mutable module variable.
  const raf = (time) => instance.raf(time * 1000)
  rafCallback = raf
  gsap.ticker.add(raf)
  gsap.ticker.lagSmoothing(0)

  return instance
}

export function destroySmoothScroll() {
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
 * Smoothly scroll to a section (selector or element), or to the top when
 * `target` is falsy. Moves keyboard focus to the section for screen readers.
 */
export function scrollToSection(target) {
  const el = typeof target === 'string' ? document.querySelector(target) : target
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches

  if (lenis) {
    lenis.scrollTo(el ?? 0, { duration: 1.6 })
  } else if (el) {
    el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' })
  } else {
    window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' })
  }

  if (el && typeof el.focus === 'function') el.focus({ preventScroll: true })
}

/** onClick handler for in-page anchors (href="#id"). */
export function handleAnchorClick(event) {
  const href = event.currentTarget.getAttribute('href')
  if (!href || !href.startsWith('#')) return
  event.preventDefault()
  scrollToSection(href === '#top' ? null : href)
}
