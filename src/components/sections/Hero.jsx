import { useLayoutEffect, useRef } from 'react'
import gsap from '../../lib/gsap'
import { MEDIA } from '../../lib/motion'
import { handleAnchorClick } from '../../lib/smoothScroll'
import { HERO } from '../../data/content'
import MagneticButton from '../ui/MagneticButton'

/**
 * Hero — the launch pad. The 3D planet + galaxy sit behind (fixed canvas);
 * the name assembles letter by letter once the loader opens, and the whole
 * block lifts away as the camera starts to travel.
 */
export default function Hero({ ready }) {
  const root = useRef(null)

  // Hide the intro elements before first paint (motion only), so nothing
  // flashes in its final state behind the loader.
  useLayoutEffect(() => {
    if (!window.matchMedia(MEDIA.motion).matches) return undefined
    const ctx = gsap.context(() => {
      gsap.set('.hero-char', { yPercent: 115, opacity: 0 })
      gsap.set('.hero-fade', { y: 26, opacity: 0 })
    }, root)
    return () => ctx.revert()
  }, [])

  useLayoutEffect(() => {
    if (!ready) return undefined
    const mm = gsap.matchMedia(root)
    mm.add(MEDIA, ({ conditions }) => {
      if (!conditions.motion) {
        gsap.set(['.hero-char', '.hero-fade'], { clearProps: 'all' })
        return
      }
      gsap
        .timeline({ defaults: { ease: 'power4.out' } })
        .fromTo(
          '.hero-char',
          { yPercent: 115, opacity: 0, rotateX: -70, filter: 'blur(10px)' },
          // clearProps: drop the per-letter 3D layers + filters once settled,
          // so the glowing name doesn't get re-composited every frame.
          { yPercent: 0, opacity: 1, rotateX: 0, filter: 'blur(0px)', duration: 1.3, stagger: 0.075, clearProps: 'transform,filter' },
        )
        .fromTo('.hero-fade', { y: 26, opacity: 0 }, { y: 0, opacity: 1, duration: 1, stagger: 0.1, clearProps: 'transform' }, 0.55)

      // The text lifts and fades as the camera leaves the planet.
      gsap.to(['.hero-content', '.hero-cue'], {
        yPercent: -22,
        opacity: 0,
        ease: 'none',
        scrollTrigger: { trigger: root.current, start: 'top top', end: 'bottom 20%', scrub: true },
      })
    })
    return () => mm.revert()
  }, [ready])

  return (
    <section
      id="hero"
      ref={root}
      tabIndex={-1}
      aria-labelledby="hero-title"
      className="relative flex min-h-[100svh] items-center overflow-hidden"
    >
      <div className="hero-content container-x relative pt-24 pb-28">
        <p className="hero-fade flex items-center gap-3 font-mono text-[11px] uppercase tracking-[0.32em] text-muted">
          <span className="pulse-dot h-1.5 w-1.5 rounded-full bg-cyan text-cyan" aria-hidden="true" />
          {HERO.location}
        </p>

        <h1 id="hero-title" className="mt-6 font-display font-bold leading-[0.82] tracking-[-0.055em] [perspective:600px]">
          <span className="sr-only">{HERO.name}</span>
          <span
            aria-hidden="true"
            className="block text-[clamp(5rem,19vw,16.5rem)] [filter:drop-shadow(0_0_28px_rgba(34,211,238,0.22))_drop-shadow(0_0_70px_rgba(167,139,250,0.18))]"
          >
            {HERO.name.split('').map((char, i) => (
              <span key={i} className="inline-block overflow-hidden pb-[0.06em] align-bottom">
                <span className="hero-char inline-block origin-bottom">{char}</span>
              </span>
            ))}
          </span>
        </h1>

        <p className="hero-fade mt-5 font-display text-[clamp(1.4rem,3.2vw,2.5rem)] font-medium tracking-tight text-ink/90">
          {HERO.role.split(' ').slice(0, -1).join(' ')}{' '}
          <span className="grad-text">{HERO.role.split(' ').slice(-1)}</span>
        </p>

        <p className="hero-fade mt-4 font-mono text-xs uppercase tracking-[0.22em] text-muted sm:text-[13px]">
          {HERO.stack}
        </p>

        <div className="hero-fade mt-10 flex flex-wrap items-center gap-4">
          <MagneticButton href="#projects" className="btn-primary">
            View projects <span aria-hidden="true">→</span>
          </MagneticButton>
          <MagneticButton href="#contact" className="btn-ghost">
            Get in touch
          </MagneticButton>
        </div>
      </div>

      <a
        href="#about"
        onClick={handleAnchorClick}
        className="hero-cue group absolute bottom-8 left-1/2 -translate-x-1/2 rounded-full"
        aria-label="Scroll to About"
      >
        <span className="hero-fade flex flex-col items-center gap-3 p-2">
          <span className="font-mono text-[10px] uppercase tracking-[0.4em] text-dim transition-colors group-hover:text-cyan">
            Scroll
          </span>
          <span className="scroll-cue" aria-hidden="true" />
        </span>
      </a>
    </section>
  )
}
