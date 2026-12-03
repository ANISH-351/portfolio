import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import gsap from '../../lib/gsap'
import { loading } from '../../lib/loading'
import { HERO } from '../../data/content'

const RADIUS = 88
const CIRCUMFERENCE = 2 * Math.PI * RADIUS
const MIN_VISIBLE_MS = 1300
const MAX_WAIT_MS = 12000

/* Writes the displayed progress straight to the DOM (no React re-render per frame). */
function paint(state, arcEl, pctEl) {
  if (arcEl) arcEl.style.strokeDashoffset = String(CIRCUMFERENCE * (1 - state.value))
  if (pctEl) pctEl.textContent = String(Math.round(state.value * 100)).padStart(2, '0')
}

/**
 * Space-themed loading screen. Tracks real progress (fonts, the lazy 3D
 * chunk + shader compile, and the astronaut model where used), then opens
 * like an iris onto the scene.
 *  - onReveal: fires as the exit starts (hero intro plays underneath)
 *  - onExited: fires when fully gone (safe to unmount)
 */
export default function Loader({ onReveal, onExited, reduced }) {
  const { progress, done } = useSyncExternalStore(loading.subscribe, loading.getSnapshot)
  const [minElapsed, setMinElapsed] = useState(false)
  const root = useRef(null)
  const arc = useRef(null)
  const pct = useRef(null)
  const shown = useRef({ value: 0 })
  const exiting = useRef(false)

  useEffect(() => {
    const min = setTimeout(() => setMinElapsed(true), reduced ? 300 : MIN_VISIBLE_MS)
    const max = setTimeout(() => loading.finishAll(), MAX_WAIT_MS)
    return () => {
      clearTimeout(min)
      clearTimeout(max)
    }
  }, [reduced])

  // Smoothly chase the real progress value.
  useEffect(() => {
    const state = shown.current
    const tween = gsap.to(state, {
      value: progress,
      duration: 0.6,
      ease: 'power2.out',
      onUpdate: () => paint(state, arc.current, pct.current),
    })
    return () => tween.kill()
  }, [progress])

  useEffect(() => {
    if (!done || !minElapsed || exiting.current) return
    exiting.current = true
    const q = gsap.utils.selector(root)
    const tl = gsap.timeline({ onComplete: onExited })

    const state = shown.current
    tl.to(state, { value: 1, duration: 0.25, onUpdate: () => paint(state, arc.current, pct.current) })
    if (reduced) {
      tl.call(onReveal).to(root.current, { autoAlpha: 0, duration: 0.4 })
      return undefined
    }
    tl.to(q('.loader-core'), { scale: 0.6, autoAlpha: 0, duration: 0.6, ease: 'power3.in' }, '+=0.05')
      .call(onReveal, [], '-=0.2')
      .fromTo(
        root.current,
        { clipPath: 'circle(150% at 50% 50%)' },
        { clipPath: 'circle(0% at 50% 50%)', duration: 1.1, ease: 'power3.inOut' },
        '-=0.25',
      )
    return undefined
  }, [done, minElapsed, onReveal, onExited, reduced])

  const label = Math.round(progress * 100)

  return (
    <div
      ref={root}
      className="fixed inset-0 z-[100] grid place-items-center overflow-hidden bg-bg"
      role="progressbar"
      aria-label="Loading the 3D scene"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={label}
    >
      <div className="space-bg" aria-hidden="true" />

      <div className="loader-core relative grid place-items-center">
        <svg className="h-56 w-56 sm:h-64 sm:w-64" viewBox="0 0 200 200" aria-hidden="true">
          <defs>
            <linearGradient id="loader-arc" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#22d3ee" />
              <stop offset="0.6" stopColor="#a78bfa" />
              <stop offset="1" stopColor="#f472b6" />
            </linearGradient>
            <radialGradient id="loader-planet" cx="0.35" cy="0.3" r="0.8">
              <stop offset="0" stopColor="#a5f3fc" />
              <stop offset="0.45" stopColor="#6d28d9" />
              <stop offset="1" stopColor="#0b1033" />
            </radialGradient>
          </defs>

          <circle cx="100" cy="100" r={RADIUS} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="1.5" />
          <circle
            ref={arc}
            cx="100"
            cy="100"
            r={RADIUS}
            fill="none"
            stroke="url(#loader-arc)"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeDasharray={CIRCUMFERENCE}
            strokeDashoffset={CIRCUMFERENCE}
            transform="rotate(-90 100 100)"
            style={{ filter: 'drop-shadow(0 0 6px rgba(34,211,238,0.6))' }}
          />

          <g className="loader-orbit-slow">
            <ellipse cx="100" cy="100" rx="62" ry="20" fill="none" stroke="rgba(167,139,250,0.35)" strokeWidth="1" transform="rotate(-20 100 100)" />
          </g>
          <circle cx="100" cy="100" r="26" fill="url(#loader-planet)" />
          <g className="loader-orbit">
            <circle cx="100" cy="42" r="3.5" fill="#22d3ee" style={{ filter: 'drop-shadow(0 0 6px #22d3ee)' }} />
          </g>
        </svg>

        <div className="mt-6 text-center">
          <p className="font-orbit text-sm font-semibold tracking-[0.6em] text-ink">{HERO.name}</p>
          <p className="mt-3 font-mono text-xs tracking-[0.3em] text-muted">
            <span ref={pct}>00</span>%
          </p>
        </div>
      </div>
    </div>
  )
}
