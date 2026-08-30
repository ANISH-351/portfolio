import { useEffect, useRef } from 'react'
import gsap from '../lib/gsap'
import { EXPERIENCE } from '../data/content'
import MaskReveal from './MaskReveal'

/**
 * Experience — magazine spread: asymmetric header, a sticky left "fact
 * sheet" whose accent line draws as you scroll, and a numbered list of
 * shipped-work bullets as hairline-ruled rows on the right.
 */
export default function Experience() {
  const section = useRef(null)

  useEffect(() => {
    const ctx = gsap.context(() => {
      /* The accent line draws itself with scroll */
      gsap.fromTo(
        '.experience-line',
        { scaleY: 0 },
        {
          scaleY: 1,
          ease: 'none',
          scrollTrigger: {
            trigger: '.experience-facts',
            start: 'top 70%',
            end: 'bottom 60%',
            scrub: 0.6,
          },
        },
      )

      /* The marker dot pops once the line begins */
      gsap.fromTo(
        '.experience-dot',
        { scale: 0, opacity: 0 },
        {
          scale: 1,
          opacity: 1,
          duration: 0.5,
          ease: 'back.out(2)',
          scrollTrigger: { trigger: '.experience-facts', start: 'top 70%' },
        },
      )

      /* Bullets cascade */
      gsap.fromTo(
        '.experience-row',
        { y: 26, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.7,
          stagger: 0.09,
          ease: 'power3.out',
          scrollTrigger: { trigger: '.experience-points', start: 'top 80%' },
        },
      )
    }, section)
    return () => ctx.revert()
  }, [])

  return (
    <section id="experience" ref={section} className="relative overflow-hidden py-[clamp(6rem,14vw,11rem)]">
      {/* Asymmetric header */}
      <div className="container-x relative z-[2] mb-16 flex flex-col gap-6 border-b border-line pb-12 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <MaskReveal className="eyebrow mb-4">02 — Experience</MaskReveal>
          <h2 className="h-display text-[clamp(2.2rem,6vw,4.4rem)] leading-none">
            <MaskReveal>
              Where I've <span className="grad-accent">shipped</span>
            </MaskReveal>
          </h2>
        </div>
        <div className="text-left lg:text-right">
          <p className="font-mono text-xs uppercase tracking-[0.24em] text-ink/80">
            {EXPERIENCE.company} · {EXPERIENCE.location}
          </p>
          <p className="mt-2 font-mono text-xs uppercase tracking-[0.24em] text-muted">
            {EXPERIENCE.period} · Full-time
          </p>
        </div>
      </div>

      {/* Content shifted right; an open LEFT lane for the astronaut. */}
      <div className="container-x relative z-[2] grid gap-14 lg:grid-cols-12 lg:gap-10">
        {/* Open lane — the astronaut's trajectory through Experience */}
        <div className="hidden lg:col-span-3" aria-hidden="true" />

        {/* Sticky fact sheet + drawing line */}
        <div className="lg:col-span-4">
          <div className="experience-facts lg:sticky lg:top-32 lg:self-start">
            <div className="relative pl-9">
              <span
                className="experience-line absolute left-0 top-2 bottom-2 w-px origin-top bg-accent"
                aria-hidden="true"
              />
              <span
                className="experience-dot absolute -left-[4px] top-2 h-2.5 w-2.5 rounded-full bg-accent shadow-glow"
                aria-hidden="true"
              />
              <p className="font-mono text-[11px] uppercase tracking-[0.3em] text-accent">
                {EXPERIENCE.role}
              </p>
              <h3 className="h-display mt-3 text-3xl leading-[0.95] text-ink lg:text-5xl">
                {EXPERIENCE.company}
              </h3>
              <p className="mt-5 max-w-md text-[15px] leading-relaxed text-muted">
                {EXPERIENCE.summary}
              </p>
              <p className="mt-6 font-mono text-xs text-muted">
                <span className="text-accent">→</span> 3 live production projects shipped
              </p>
            </div>
          </div>
        </div>

        {/* Shipped-work ledger */}
        <div className="experience-points lg:col-span-5">
          {EXPERIENCE.points.map((point, i) => (
            <div
              key={point}
              className="experience-row group grid gap-4 border-b border-line py-7 transition-colors duration-300 hover:border-line-strong sm:grid-cols-[56px_1fr] sm:gap-6"
            >
              <span className="font-mono text-xs text-accent/70">0{i + 1}</span>
              <p className="text-[15px] leading-relaxed text-ink/80 transition-colors group-hover:text-ink md:text-base">
                {point}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}