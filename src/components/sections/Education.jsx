import { useRef } from 'react'
import gsap from '../../lib/gsap'
import { useScrollMotion } from '../../lib/motion'
import { CERTIFICATIONS, EDUCATION } from '../../data/content'
import SectionHeading from '../ui/SectionHeading'

/**
 * Education — a quiet stop beside a small ringed moon (WebGL, left).
 * Degree cards and the certification log swing up from depth.
 */
export default function Education() {
  const root = useRef(null)

  useScrollMotion(root, ({ motion }, el) => {
    if (!motion) return
    gsap.utils.toArray(el.querySelectorAll('.edu-card')).forEach((card, i) => {
      gsap.fromTo(
        card,
        { y: 70, opacity: 0, rotateX: 20, transformPerspective: 1000 },
        {
          y: 0,
          opacity: 1,
          rotateX: 0,
          duration: 1.1,
          delay: (i % 2) * 0.12,
          ease: 'power3.out',
          clearProps: 'transform',
          scrollTrigger: { trigger: card, start: 'top 90%', once: true },
        },
      )
    })
  })

  return (
    <section
      id="education"
      ref={root}
      tabIndex={-1}
      aria-labelledby="education-title"
      className="relative py-[clamp(7rem,14vw,11rem)]"
    >
      <div className="container-x grid gap-12 lg:grid-cols-12">
        {/* Open lane — the ringed moon (WebGL) */}
        <div className="hidden lg:col-span-5 lg:block" aria-hidden="true" />

        <div className="lg:col-span-7">
          <SectionHeading id="education-title" index="05" label="Education" title="The" accent="foundation" />

          <div className="mt-10 grid gap-4 sm:grid-cols-2">
            {EDUCATION.map((entry) => (
              <article key={entry.degree} className="edu-card glass glass-hover p-7">
                <p className="font-mono text-[11px] uppercase tracking-[0.25em] text-cyan">
                  <time>{entry.period}</time>
                </p>
                <h3 className="mt-4 font-display text-2xl font-bold tracking-tight text-ink">{entry.degree}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">{entry.school}</p>
                <p className="mt-5 inline-flex rounded-full border border-line px-3 py-1 font-mono text-[11px] uppercase tracking-[0.15em] text-ink/80">
                  {entry.meta}
                </p>
              </article>
            ))}
          </div>

          <div className="edu-card glass mt-4 p-7">
            <h3 className="font-mono text-[11px] uppercase tracking-[0.3em] text-muted">Certifications</h3>
            <ol className="mt-4 divide-y divide-line">
              {CERTIFICATIONS.map((cert, i) => (
                <li key={cert} className="flex items-baseline gap-5 py-4 first:pt-1 last:pb-1">
                  <span className="font-orbit text-sm font-semibold text-violet" aria-hidden="true">
                    {String(i + 1).padStart(2, '0')}
                  </span>
                  <p className="text-[15px] leading-snug text-ink/90">{cert}</p>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>
    </section>
  )
}
