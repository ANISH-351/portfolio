import { useEffect, useRef } from 'react'
import gsap from '../lib/gsap'

/**
 * Brief page-load intro: the letters of the name assemble, an accent bar
 * sweeps across, then the whole curtain lifts. Calls `onDone` as the
 * curtain starts to lift so the hero can reveal underneath it.
 */
export default function Preloader({ onDone }) {
  const root = useRef(null)
  const fired = useRef(false)

  useEffect(() => {
    const finish = () => {
      if (!fired.current) {
        fired.current = true
        onDone()
      }
    }

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ defaults: { ease: 'power3.out' } })

      tl.fromTo(
        '.pre-letter',
        { yPercent: 130, opacity: 0, scale: 1.1 },
        { yPercent: 0, opacity: 1, scale: 1, duration: 0.6, stagger: 0.07 },
        0.1,
      )
        .fromTo(
          '.pre-bar',
          { scaleX: 0 },
          { scaleX: 1, duration: 0.7, ease: 'power2.inOut' },
          0.45,
        )
        // Lift the curtain while the hero intro begins underneath.
        .to('.pre-panel', { yPercent: -100, duration: 0.9, ease: 'power4.inOut' }, 1.05)
        .call(finish, [], 1.05)
    }, root)

    return () => ctx.revert()
  }, [onDone])

  return (
    <div ref={root} className="fixed inset-0 z-[95]">
      <div className="pre-panel absolute inset-0 flex flex-col items-center justify-center bg-bg">
        <h1 className="h-display text-[clamp(4rem,17vw,16rem)] leading-none tracking-tight">
          {'ANISH'.split('').map((letter, i) => (
            <span key={i} className="pre-letter inline-block will-transform">
              <span className="grad-accent">{letter}</span>
            </span>
          ))}
        </h1>
        <div className="pre-bar absolute bottom-0 left-0 h-[3px] w-full origin-left scale-x-0 bg-accent" />
      </div>
    </div>
  )
}