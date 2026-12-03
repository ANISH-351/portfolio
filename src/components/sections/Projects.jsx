import { useRef } from 'react'
import gsap from '../../lib/gsap'
import { useScrollMotion } from '../../lib/motion'
import { handleAnchorClick } from '../../lib/smoothScroll'
import { PROJECTS, PROJECTS_COPY } from '../../data/content'
import SectionHeading from '../ui/SectionHeading'
import TiltCard from '../ui/TiltCard'

/* Decorative planet glyph colours, one per card. */
const HUES = [
  ['#22d3ee', '#1e3a8a'],
  ['#f472b6', '#4c1d95'],
  ['#a78bfa', '#1e1b4b'],
  ['#5eead4', '#134e4a'],
]

function ExternalLink({ href, children, className }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={className}>
      {children}
      <span aria-hidden="true"> ↗</span>
      <span className="sr-only"> (opens in a new tab)</span>
    </a>
  )
}

function ProjectCard({ project, hue }) {
  const titleId = `project-${project.index}`
  return (
    <TiltCard as="article" max={5} className="glass glass-hover p-7 sm:p-9" aria-labelledby={titleId}>
      <div className="relative z-[2] flex flex-col">
        <div className="flex items-center justify-between gap-6">
          <div className="flex items-baseline gap-4">
            <span
              className="font-orbit text-4xl font-bold leading-none text-transparent [-webkit-text-stroke:1px_rgba(165,243,252,0.6)] md:text-5xl"
              aria-hidden="true"
            >
              {project.index}
            </span>
            <p className="font-mono text-[10px] uppercase tracking-[0.3em] text-cyan">{project.tag}</p>
          </div>
          <span
            className="planet-glyph relative block h-12 w-12 shrink-0 md:h-14 md:w-14"
            style={{ '--hue-a': hue[0], '--hue-b': hue[1] }}
            aria-hidden="true"
          />
        </div>

        {project.image && (
          <img
            src={project.image}
            alt={`Screenshot of ${project.title}`}
            loading="lazy"
            className="mt-6 aspect-video w-full rounded-xl border border-line object-cover"
          />
        )}

        <h3 id={titleId} className="mt-5 font-display text-[clamp(1.6rem,2.6vw,2.2rem)] font-bold leading-tight tracking-tight text-ink">
          {project.title}
        </h3>

        <ul className="mt-4 flex flex-wrap gap-2" aria-label="Tech stack">
          {project.tech.map((t) => (
            <li key={t} className="chip">
              {t}
            </li>
          ))}
        </ul>

        <ul className="mt-6 space-y-2">
          {project.bullets.map((b) => (
            <li key={b} className="flex gap-3 text-sm leading-relaxed text-muted">
              <span className="mt-[0.6em] h-1 w-1 shrink-0 rounded-full bg-cyan shadow-[0_0_6px_#22d3ee]" aria-hidden="true" />
              <span>{b}</span>
            </li>
          ))}
        </ul>

        <div className="mt-7 flex flex-wrap items-center gap-6">
          <ExternalLink href={project.live} className="link-line font-display text-base font-semibold text-cyan">
            View project<span className="sr-only">: {project.title}</span>
          </ExternalLink>
          {project.github && (
            <ExternalLink href={project.github} className="link-line text-sm font-medium text-ink/80 hover:text-ink">
              GitHub<span className="sr-only">: {project.title}</span>
            </ExternalLink>
          )}
        </div>
      </div>
    </TiltCard>
  )
}

/**
 * Projects — the nebula. Large screens: the section pins and the gallery
 * travels sideways while the camera drifts through the nebula; each card
 * swings in from deep space. The horizontal layout is only switched on while
 * that pin exists, so other screens always get a normal vertical stack.
 */
export default function Projects() {
  const root = useRef(null)
  const track = useRef(null)

  useScrollMotion(root, ({ pin, motion }, el) => {
    const flyers = gsap.utils.toArray(el.querySelectorAll('.project-fly'))
    if (!motion) return undefined

    if (pin) {
      el.classList.add('projects-h')
      const distance = () => Math.max(0, track.current.scrollWidth - window.innerWidth)
      const slide = gsap.to(track.current, {
        x: () => -distance(),
        ease: 'none',
        scrollTrigger: {
          trigger: el,
          start: 'top top',
          end: () => `+=${distance()}`,
          pin: true,
          scrub: 1,
          anticipatePin: 1,
          invalidateOnRefresh: true,
        },
      })

      flyers.forEach((card) => {
        gsap.fromTo(
          card,
          { opacity: 0, rotateY: -38, z: -380, xPercent: 16, transformPerspective: 1400 },
          {
            opacity: 1,
            rotateY: 0,
            z: 0,
            xPercent: 0,
            ease: 'power2.out',
            scrollTrigger: { trigger: card, containerAnimation: slide, start: 'left 100%', end: 'left 60%', scrub: true },
          },
        )
      })
      return () => el.classList.remove('projects-h')
    }

    flyers.forEach((card) => {
      gsap.fromTo(
        card,
        { opacity: 0, y: 80, rotateX: 18, transformPerspective: 1000 },
        {
          opacity: 1,
          y: 0,
          rotateX: 0,
          duration: 1.1,
          ease: 'power3.out',
          clearProps: 'transform',
          scrollTrigger: { trigger: card, start: 'top 90%', once: true },
        },
      )
    })
    return undefined
  })

  return (
    <section
      id="projects"
      ref={root}
      tabIndex={-1}
      aria-labelledby="projects-title"
      className="projects relative overflow-hidden py-[clamp(7rem,13vw,10rem)]"
    >
      <div ref={track} className="projects-track">
        <div className="projects-intro">
          <SectionHeading
            id="projects-title"
            index="04"
            label="Projects"
            title="Work that's"
            accent="live"
            lead={
              <>
                {PROJECTS_COPY.lead}
                <span className="projects-hint"> — {PROJECTS_COPY.hint}</span>
                <span className="projects-stop">.</span>
              </>
            }
          />
        </div>

        {PROJECTS.map((project, i) => (
          <div key={project.index} className="project-fly">
            <ProjectCard project={project} hue={HUES[i % HUES.length]} />
          </div>
        ))}

        <div className="project-fly projects-outro">
          <p className="font-display text-2xl font-semibold leading-snug text-muted">
            {PROJECTS_COPY.closing}{' '}
            <a href="#contact" onClick={handleAnchorClick} className="link-line grad-text">
              {PROJECTS_COPY.closingCta}
            </a>
          </p>
        </div>
      </div>
    </section>
  )
}
