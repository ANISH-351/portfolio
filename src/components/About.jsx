import { useEffect, useRef } from 'react'
import gsap from '../lib/gsap'
import { ABOUT_LINES, ABOUT_STATS } from '../data/content'
import MaskReveal from './MaskReveal'

/* Ragged-right offsets so the paragraph reads like an editorial cover. */
const RAGS = ['ml-0', 'lg:ml-[8%]', 'lg:ml-[3%]', 'lg:ml-[12%]', 'lg:ml-[6%]', 'lg:ml-[9%]']

/**
 * About — the resume summary as a huge, scrolled-revealed statement with a
 * ragged right edge, a vertical kicker rail, and a hairline stats strip.
 */
export default function About() {
  const section = useRef(null)

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.fromTo(
        '.about-stat-item',
        { y: 26, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.8,
          stagger: 0.1,
          ease: 'power3.out',
          scrollTrigger: { trigger: '.about-stats', start: 'top 88%' },
        },
      )
    }, section)
    return () => ctx.revert()
  }, [])

  return (
    <section id="about" ref={section} className="relative overflow-hidden py-[clamp(7rem,15vw,13rem)]">
      {/* Editorial watermark */}
      <span
        className="text-outline pointer-events-none absolute -left-[4vw] -bottom-[8vw] h-display select-none text-[28vw] leading-none opacity-50"
        aria-hidden="true"
      >
        ABOUT
      </span>
      {/* Original editorial layout — kicker rail + statement left-set with a
          clear open right space (the astronaut drifts nearby as About reads). */}
      <div className="relative z-[2] container-x grid gap-14 lg:grid-cols-12 lg:gap-8">
        {/* Vertical kicker rail */}
        <div className="flex items-start gap-5 lg:col-span-2">
          <span
            className="vertical-text font-mono text-[11px] uppercase tracking-[0.35em] text-accent"
            aria-hidden="true"
          >
            About — 01
          </span>
          <span className="mt-2 h-28 w-px bg-accent/50" aria-hidden="true" />
        </div>

        {/* The punchy statement — left-set, ragged, with clear right space */}
        <div className="mt-2 lg:col-span-8 lg:col-start-3">
          <MaskReveal
            className="mb-6 max-w-xs"
            innerClassName="font-mono text-xs leading-relaxed text-muted"
          >
            Full Stack Developer based in Coimbatore — building for the web since Dec 2023.
          </MaskReveal>
          <div className="space-y-1">
            {ABOUT_LINES.map((line, i) => {
              const isLong = i === ABOUT_LINES.length - 1
              return (
                <MaskReveal
                  key={line}
                  delay={i * 0.08}
                  className={`${RAGS[i]} ${isLong ? 'max-w-2xl' : ''}`}
                  innerClassName={
                    isLong
                      ? 'font-sans font-normal text-[clamp(1.05rem,2.5vw,1.5rem)] leading-snug text-muted'
                      : 'h-display text-[clamp(1.55rem,4.4vw,2.9rem)] leading-[1.12]'
                  }
                >
                  {line}
                </MaskReveal>
              )
            })}
          </div>
        </div>

        {/* Open right column — the astronaut’s lane through About */}
        <div className="hidden lg:col-span-2" aria-hidden="true" />
      </div>

      {/* Stats strip — hairline ruled, like a stock ticker */}
      <div className="about-stats container-x relative z-[2] mt-20 lg:pr-[16vw]">
        <div className="grid grid-cols-3 border-t border-line">
          {ABOUT_STATS.map((stat) => (
            <div
              key={stat.label}
              className="about-stat-item border-r border-line px-4 py-8 last:border-r-0 sm:px-8"
            >
              <p className="h-display text-[clamp(2rem,7vw,4.6rem)] leading-none text-ink">{stat.value}</p>
              <p className="mt-3 font-mono text-[10px] uppercase tracking-[0.22em] text-muted sm:text-[11px]">
                {stat.label}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}