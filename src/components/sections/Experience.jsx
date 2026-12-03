import { useRef } from 'react'
import gsap, { ScrollTrigger } from '../../lib/gsap'
import { useScrollMotion } from '../../lib/motion'
import { EXPERIENCE } from '../../data/content'
import SectionHeading from '../ui/SectionHeading'

/**
 * Experience — mission log. The glass card flies in from depth; a glowing
 * trajectory line draws down the timeline as you scroll and each point
 * "lights up" as the line reaches it. The asteroid belt drifts by on the left.
 */
export default function Experience() {
  const root = useRef(null)

  useScrollMotion(root, ({ motion }, el) => {
    const items = [...el.querySelectorAll('.xp-item')]
    if (!motion) {
      items.forEach((item) => item.classList.add('is-lit'))
      return () => items.forEach((item) => item.classList.remove('is-lit'))
    }

    // Hinge in from the top edge (no vertical offset), so the timeline
    // triggers inside the card are measured at their real positions.
    gsap.fromTo(
      el.querySelector('.xp-card'),
      { opacity: 0, rotateX: 12, transformPerspective: 1400, transformOrigin: '50% 0%' },
      {
        opacity: 1,
        rotateX: 0,
        duration: 1.3,
        ease: 'power3.out',
        clearProps: 'transform',
        scrollTrigger: { trigger: el.querySelector('.xp-card'), start: 'top 88%', once: true },
      },
    )

    gsap.fromTo(
      el.querySelector('.xp-line-fill'),
      { scaleY: 0 },
      {
        scaleY: 1,
        ease: 'none',
        scrollTrigger: { trigger: el.querySelector('.xp-list'), start: 'top 70%', end: 'bottom 60%', scrub: 0.6 },
      },
    )

    const triggers = items.map((item) =>
      ScrollTrigger.create({
        trigger: item,
        start: 'top 68%',
        onEnter: () => item.classList.add('is-lit'),
        onLeaveBack: () => item.classList.remove('is-lit'),
      }),
    )

    gsap.utils.toArray(items).forEach((item) => {
      gsap.fromTo(
        item.querySelector('.xp-text'),
        { x: 24, opacity: 0 },
        {
          x: 0,
          opacity: 1,
          duration: 0.8,
          ease: 'power3.out',
          scrollTrigger: { trigger: item, start: 'top 88%', once: true },
        },
      )
    })

    return () => {
      triggers.forEach((t) => t.kill())
      items.forEach((item) => item.classList.remove('is-lit'))
    }
  })

  return (
    <section
      id="experience"
      ref={root}
      tabIndex={-1}
      aria-labelledby="experience-title"
      className="relative py-[clamp(7rem,14vw,11rem)]"
    >
      <div className="container-x grid gap-12 lg:grid-cols-12">
        {/* Open lane — the asteroid belt drifts past here (WebGL) */}
        <div className="hidden lg:col-span-5 lg:block" aria-hidden="true" />

        <div className="lg:col-span-7">
          <SectionHeading id="experience-title" index="03" label="Experience" title="Where I've" accent="shipped" />

          <article className="xp-card glass mt-10 p-6 sm:p-9">
            <header className="flex flex-col gap-4 border-b border-line pb-7 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="font-mono text-[11px] uppercase tracking-[0.3em] text-cyan">{EXPERIENCE.role}</p>
                <h3 className="mt-3 font-display text-3xl font-bold tracking-tight text-ink md:text-4xl">
                  {EXPERIENCE.company}
                </h3>
              </div>
              <div className="font-mono text-xs uppercase tracking-[0.2em] text-muted sm:text-right">
                <p>{EXPERIENCE.location}</p>
                <p className="mt-1.5">
                  <time>{EXPERIENCE.period}</time> · Full-time
                </p>
              </div>
            </header>

            <p className="mt-6 text-[15px] leading-relaxed text-muted md:text-base">{EXPERIENCE.summary}</p>

            <div className="xp-list relative mt-9 pl-9">
              <span className="absolute left-[7px] top-2 bottom-2 w-px bg-white/10" aria-hidden="true" />
              <span
                className="xp-line-fill absolute left-[7px] top-2 bottom-2 w-px origin-top bg-gradient-to-b from-cyan via-violet to-pink shadow-[0_0_12px_rgba(34,211,238,0.8)]"
                aria-hidden="true"
              />
              <ol className="space-y-7">
              {EXPERIENCE.points.map((point, i) => (
                <li key={point} className="xp-item relative">
                  <span
                    className="xp-node absolute -left-9 top-1.5 h-[15px] w-[15px] rounded-full border border-white/25 bg-bg"
                    aria-hidden="true"
                  />
                  <div className="xp-text flex gap-4">
                    <span className="pt-0.5 font-mono text-[11px] text-dim" aria-hidden="true">
                      {String(i + 1).padStart(2, '0')}
                    </span>
                    <p className="text-[15px] leading-relaxed text-ink/85">{point}</p>
                  </div>
                </li>
              ))}
              </ol>
            </div>

            <p className="mt-9 flex items-center gap-2 font-mono text-xs text-muted">
              <span className="text-cyan" aria-hidden="true">
                →
              </span>
              {EXPERIENCE.highlight}
            </p>
          </article>
        </div>
      </div>
    </section>
  )
}
