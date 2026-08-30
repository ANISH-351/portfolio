import { useEffect, useRef } from 'react'
import gsap from '../lib/gsap'
import { CERTIFICATIONS, EDUCATION } from '../data/content'
import MaskReveal from './MaskReveal'

/**
 * Education & Certifications — an asymmetric spread: right-set headline,
 * degrees as big hairline rows on the left, numbered certifications ledger
 * on the right.
 */
export default function Education() {
  const section = useRef(null)

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.fromTo(
        '.edu-row',
        { y: 30, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.8,
          stagger: 0.1,
          ease: 'power3.out',
          scrollTrigger: { trigger: '.edu-list', start: 'top 80%' },
        },
      )
      gsap.fromTo(
        '.cert-row',
        { y: 20, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.55,
          stagger: 0.07,
          ease: 'power3.out',
          scrollTrigger: { trigger: '.cert-list', start: 'top 85%' },
        },
      )
    }, section)
    return () => ctx.revert()
  }, [])

  return (
    <section id="education" ref={section} className="relative overflow-hidden py-[clamp(6rem,14vw,11rem)]">
      <div className="container-x relative z-[2]">
        {/* Left-set headline — asymmetric against the astronaut lane on the right */}
        <div className="mb-14 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <p className="font-mono text-[11px] uppercase tracking-[0.3em] text-accent">04 — Education</p>
          <h2 className="h-display text-[clamp(2.2rem,6vw,4.4rem)] leading-none md:text-left">
            <MaskReveal inline>
              The <span className="grad-accent">foundation</span>
            </MaskReveal>
          </h2>
        </div>

        <div className="grid gap-14 lg:grid-cols-12 lg:gap-8">
          {/* Open lane — astronaut drifts through the left */}
          <div className="hidden lg:col-span-3" aria-hidden="true" />

          {/* Degrees — big rows */}
          <div className="edu-list lg:col-span-5">
            {EDUCATION.map((entry) => (
              <div
                key={entry.degree}
                className="edu-row group grid gap-3 border-b border-line py-9 transition-colors duration-300 hover:border-line-strong sm:grid-cols-[110px_1fr] sm:gap-8"
              >
                <p className="font-mono text-xs uppercase tracking-[0.2em] text-accent/80 sm:pt-2 md:pt-1">
                  {entry.period}
                </p>
                <div>
                  <h3 className="h-display text-2xl text-ink transition-colors group-hover:text-accent md:text-3xl">
                    {entry.degree}
                  </h3>
                  <p className="mt-1 text-sm text-muted">{entry.school}</p>
                  <p className="mt-3 font-mono text-[11px] uppercase tracking-[0.18em] text-muted">{entry.meta}</p>
                </div>
              </div>
            ))}
          </div>

          {/* Certifications — numbered ledger */}
          <div className="lg:col-span-4">
            <p className="mb-2 font-mono text-[11px] uppercase tracking-[0.3em] text-muted">Certifications</p>
            <div className="cert-list">
              {CERTIFICATIONS.map((cert, i) => (
                <div
                  key={cert}
                  className="cert-row flex items-baseline gap-5 border-b border-line py-5 transition-colors duration-300 hover:border-line-strong"
                >
                  <span className="h-display text-lg text-accent/70">0{i + 1}</span>
                  <p className="text-[15px] leading-snug text-ink/85">{cert}</p>
                </div>
              ))}
            </div>
            <p className="mt-6 font-mono text-xs text-muted">Scaler · ICT &amp; Honeywell</p>
          </div>
        </div>
      </div>
    </section>
  )
}