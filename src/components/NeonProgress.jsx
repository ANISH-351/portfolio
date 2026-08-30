import { useEffect, useRef } from 'react'
import gsap from '../lib/gsap'
import { scrollStore } from '../lib/scrollStore'

/**
 * NeonProgress — a thin top edge that fills across the viewport as you
 * scroll. Driven straight off the shared scroll store via the GSAP ticker
 * so it stays buttery even while Lenis is smoothing.
 */
export default function NeonProgress() {
  const glowRef = useRef(null)

  useEffect(() => {
    const tick = () => {
      if (!glowRef.current) return
      gsap.set(glowRef.current, {
        attr: { 'stroke-dashoffset': 1000 * (1 - scrollStore.progress) },
      })
    }
    gsap.ticker.add(tick)
    return () => gsap.ticker.remove(tick)
  }, [])

  return (
    <div className="pointer-events-none fixed inset-x-0 top-0 z-[70] h-[3px]" aria-hidden="true">
      <svg className="block h-full w-full" preserveAspectRatio="none" viewBox="0 0 1440 3">
        {/* faint full-length track */}
        <path
          d="M0 1.5 L1440 1.5"
          pathLength="1000"
          stroke="var(--color-line)"
          strokeWidth="1"
          fill="none"
          strokeDasharray="1000"
        />
        {/* glowing fill */}
        <path
          ref={glowRef}
          d="M0 1.5 L1440 1.5"
          pathLength="1000"
          stroke="var(--neon)"
          strokeWidth="3"
          strokeLinecap="round"
          fill="none"
          strokeDasharray="1000"
          strokeDashoffset="1000"
          style={{ filter: 'drop-shadow(0 0 5px var(--neon))' }}
        />
      </svg>
    </div>
  )
}