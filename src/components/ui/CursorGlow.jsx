import { useEffect, useRef } from 'react'
import gsap from '../../lib/gsap'
import useMediaQuery from '../../hooks/useMediaQuery'
import usePrefersReducedMotion from '../../hooks/usePrefersReducedMotion'

const INTERACTIVE = 'a, button, [role="button"], [data-cursor]'

/**
 * A soft nebula glow that trails the pointer (lighting up space behind the
 * content) plus a ring that swells over links and buttons. The native cursor
 * stays visible. Mouse/trackpad only; off under reduced motion.
 */
export default function CursorGlow() {
  const finePointer = useMediaQuery('(pointer: fine)')
  const reduced = usePrefersReducedMotion()
  const enabled = finePointer && !reduced
  const glow = useRef(null)
  const ring = useRef(null)

  useEffect(() => {
    if (!enabled) return undefined
    const g = glow.current
    const r = ring.current
    const glowX = gsap.quickTo(g, 'x', { duration: 0.9, ease: 'power3' })
    const glowY = gsap.quickTo(g, 'y', { duration: 0.9, ease: 'power3' })
    const ringX = gsap.quickTo(r, 'x', { duration: 0.2, ease: 'power3' })
    const ringY = gsap.quickTo(r, 'y', { duration: 0.2, ease: 'power3' })
    let visible = false

    const onMove = (e) => {
      if (e.pointerType && e.pointerType !== 'mouse' && e.pointerType !== 'pen') return
      if (!visible) {
        visible = true
        gsap.set([g, r], { x: e.clientX, y: e.clientY })
        gsap.to([g, r], { autoAlpha: 1, duration: 0.4, overwrite: 'auto' })
      }
      glowX(e.clientX)
      glowY(e.clientY)
      ringX(e.clientX)
      ringY(e.clientY)
      const target = e.target instanceof Element ? e.target.closest(INTERACTIVE) : null
      r.classList.toggle('is-hover', Boolean(target))
    }
    const onLeave = () => {
      visible = false
      gsap.to([g, r], { autoAlpha: 0, duration: 0.3, overwrite: 'auto' })
    }

    window.addEventListener('pointermove', onMove, { passive: true })
    document.documentElement.addEventListener('pointerleave', onLeave)
    return () => {
      window.removeEventListener('pointermove', onMove)
      document.documentElement.removeEventListener('pointerleave', onLeave)
      gsap.killTweensOf([g, r])
    }
  }, [enabled])

  if (!enabled) return null

  return (
    <>
      <div ref={glow} className="cursor-glow" aria-hidden="true" />
      <div ref={ring} className="cursor-ring" aria-hidden="true">
        <span />
      </div>
    </>
  )
}
