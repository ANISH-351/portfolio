import { useEffect } from 'react'
import gsap from './gsap'

/**
 * Media conditions shared by every scroll animation.
 *  - motion: full animation allowed
 *  - reduce: user asked for reduced motion → content is shown statically
 *  - pin:    large enough (and motion allowed) for pinned / scrubbed scenes
 */
export const MEDIA = {
  motion: '(prefers-reduced-motion: no-preference)',
  reduce: '(prefers-reduced-motion: reduce)',
  pin: '(min-width: 1024px) and (min-height: 700px) and (prefers-reduced-motion: no-preference)',
}

/**
 * Runs `setup(conditions, root)` inside a gsap.matchMedia scoped to `scopeRef`.
 * Everything created inside (tweens, ScrollTriggers, pins) is reverted on
 * unmount and re-created when a media condition flips (resize, OS setting).
 * `setup` may return a cleanup function.
 */
export function useScrollMotion(scopeRef, setup) {
  useEffect(() => {
    const root = scopeRef.current
    if (!root) return undefined
    const mm = gsap.matchMedia(root)
    mm.add(MEDIA, (context) => setup(context.conditions, root))
    return () => mm.revert()
    // `setup` is defined inline by callers; it only reads refs/constants.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scopeRef])
}

/** Fade + rise each element once as it enters the viewport. */
export function revealEach(elements, { y = 48, start = 'top 88%', duration = 1, ...vars } = {}) {
  gsap.utils.toArray(elements).forEach((el) => {
    gsap.fromTo(
      el,
      { y, opacity: 0 },
      {
        y: 0,
        opacity: 1,
        duration,
        ease: 'power3.out',
        ...vars,
        scrollTrigger: { trigger: el, start, once: true },
      },
    )
  })
}

/** Parse "1.5+" → { value: 1.5, decimals: 1, suffix: '+' } for count-ups. */
export function parseStat(text) {
  const match = /^([\d.]+)(.*)$/.exec(text)
  if (!match) return null
  const decimals = match[1].includes('.') ? match[1].split('.')[1].length : 0
  return { value: Number.parseFloat(match[1]), decimals, suffix: match[2] }
}
