import { useEffect, useRef } from 'react'
import gsap from '../lib/gsap'
import { PROJECTS } from '../data/content'
import MaskReveal from './MaskReveal'
import TiltCard from './TiltCard'

/**
 * Projects — desktop: the section pins and the gallery scrubs horizontally
 * as you scroll vertically. Mobile/tablet: cards stack vertically and reveal
 * on scroll. Cards use gsap.matchMedia so each case only exists on its size.
 * Cards are styled as editorial plates with an accent edge + outlined index.
 */
export default function Projects() {
  const section = useRef(null)
  const track = useRef(null)

  useEffect(() => {
    const mm = gsap.matchMedia()

    /* Desktop — pinned horizontal gallery */
    mm.add('(min-width: 1024px)', () => {
      const cards = gsap.utils.toArray('.project-card', track.current)

      const [firstCard, ...restCards] = cards

      const tl = gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: {
          trigger: section.current,
          pin: true,
          scrub: 1,
          start: 'top top',
          end: () => `+=${track.current.scrollWidth - window.innerWidth}`,
          invalidateOnRefresh: true,
        },
      })

      // First card is already there the moment the section pins — no fade-in.
      gsap.set(firstCard, { opacity: 1, y: 0 })

      tl.fromTo(
        track.current,
        { x: 0 },
        { x: () => -(track.current.scrollWidth - window.innerWidth) },
      )
        // Remaining cards rise/fade in as the horizontal scrub progresses
        .fromTo(restCards, { opacity: 0, y: 70 }, { opacity: 1, y: 0, duration: 0.4, stagger: 0.05 }, 0)
    })

    /* Mobile & tablet — stacked vertical cards */
    mm.add('(max-width: 1023px)', () => {
      gsap.fromTo(
        '.project-card',
        { y: 56, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.9,
          stagger: 0.12,
          ease: 'power3.out',
          scrollTrigger: { trigger: section.current, start: 'top 78%' },
        },
      )
    })

    return () => mm.revert()
  }, [])

  return (
    <section id="projects" ref={section} className="relative overflow-hidden py-[clamp(5rem,13vw,10rem)] lg:py-0">
      <div className="container-x relative z-[2] mb-14 lg:mb-0 lg:pt-28">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <MaskReveal className="eyebrow mb-4">03 — Projects</MaskReveal>
            <h2 className="h-display text-[clamp(2rem,6vw,4rem)] leading-none">
              <MaskReveal>
                Work that's <span className="grad-accent">live</span>
              </MaskReveal>
            </h2>
          </div>
          <MaskReveal delay={0.1}>
            <p className="max-w-xs text-sm leading-relaxed text-muted lg:text-right">
              Production applications shipped for real users — keep scrolling, the gallery moves sideways.
            </p>
          </MaskReveal>
        </div>
      </div>

      {/* Horizontal track (desktop) / vertical stack (mobile) */}
      <div
        ref={track}
        className="relative z-[2] mt-12 flex shrink-0 flex-col items-center gap-8 px-6 will-transform lg:mt-0 lg:w-max lg:flex-row lg:items-stretch lg:gap-[3vw] lg:px-[8vw] lg:pt-10 lg:pb-28"
      >
        {PROJECTS.map((project) => (
          <TiltCard
            key={project.index}
            className="project-card card group w-full max-w-3xl shrink-0 border-l-2 border-l-accent/50 transition-colors hover:border-l-accent lg:w-[min(68vw,860px)]"
            max={5}
          >
            <div className="flex h-full flex-col p-8 md:p-12">
              {/* Top row — outlined index + mono tag */}
              <div className="flex items-baseline justify-between">
                <span
                  aria-hidden="true"
                  className="h-display text-6xl leading-none text-transparent opacity-45 transition-opacity duration-300 group-hover:opacity-100 md:text-7xl [-webkit-text-stroke:1px_var(--color-accent)]"
                >
                  {project.index}
                </span>
                <span className="font-mono text-[10px] uppercase tracking-[0.28em] text-accent">
                  {project.tag}
                </span>
              </div>

              <h3 className="h-display mt-8 text-[clamp(1.6rem,3.4vw,2.6rem)] leading-none text-ink">
                {project.title}
              </h3>

              {/* Tech stack — slash separated, mono */}
              <p className="mt-5 font-mono text-xs uppercase tracking-[0.16em] text-muted">
                {project.tech.join('  /  ')}
              </p>

              {/* Description */}
              <ul className="mt-7 space-y-3">
                {project.bullets.map((b) => (
                  <li key={b} className="flex gap-3 text-sm leading-relaxed text-muted md:text-[15px]">
                    <span className="mt-[0.55em] h-1.5 w-1.5 shrink-0 rounded-full bg-accent" aria-hidden="true" />
                    <span>{b}</span>
                  </li>
                ))}
              </ul>

              {/* Links */}
              <div className="mt-auto flex items-center gap-8 pt-8">
                <a
                  href={project.live}
                  target="_blank"
                  rel="noreferrer"
                  className="link-line h-display text-xl text-accent"
                >
                  View project <span aria-hidden="true">↗</span>
                </a>
                {project.github && (
                  <a
                    href={project.github}
                    target="_blank"
                    rel="noreferrer"
                    className="link-line text-sm font-medium text-ink/80 hover:text-ink"
                  >
                    GitHub ↗
                  </a>
                )}
              </div>
            </div>
          </TiltCard>
        ))}

        {/* Closing spacer card */}
        <div className="hidden w-[min(30vw,380px)] shrink-0 items-center lg:flex">
          <p className="h-display text-2xl leading-snug text-muted">
            Want the next project on this wall? <span className="grad-accent">Let's talk.</span>
          </p>
        </div>
      </div>
    </section>
  )
}