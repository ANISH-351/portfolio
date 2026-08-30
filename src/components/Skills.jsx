import { useEffect, useRef } from 'react'
import gsap from '../lib/gsap'
import { SKILL_GROUPS } from '../data/content'
import MaskReveal from './MaskReveal'
import LogoMarquee from './LogoMarquee'

/**
 * Skills — a full-bleed dual-direction logo ticker up top, then the stack
 * as an editorial ledger: sticky index column beside hairline-ruled rows
 * with a numbered side margin and slash-separated skills.
 */
export default function Skills() {
  const section = useRef(null)

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.fromTo(
        '.skill-row',
        { y: 28, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.75,
          stagger: 0.07,
          ease: 'power3.out',
          scrollTrigger: { trigger: '.skill-ledger', start: 'top 80%' },
        },
      )
    }, section)
    return () => ctx.revert()
  }, [])

  return (
    <section id="skills" ref={section} className="relative overflow-hidden py-[clamp(6rem,14vw,11rem)]">
      {/* Editorial watermark */}
      <span
        className="text-outline pointer-events-none absolute -right-[3vw] top-6 h-display select-none text-[20vw] leading-none opacity-40"
        aria-hidden="true"
      >
        SKILLS
      </span>

      <div className="container-x relative z-[2] mb-14 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between lg:pl-[6vw]">
        <div>
          <MaskReveal className="eyebrow mb-4">01 — Toolkit</MaskReveal>
          <h2 className="h-display text-[clamp(2.2rem,6vw,4.4rem)] leading-none">
            <MaskReveal>
              The stack I <span className="grad-accent">ship</span>
            </MaskReveal>
          </h2>
        </div>
        <MaskReveal delay={0.1}>
          <p className="max-w-xs text-sm leading-relaxed text-muted lg:text-right">
            A pragmatic set picked for shipping fast and scaling clean — from database schema to polished UI.
          </p>
        </MaskReveal>
      </div>

      {/* Full-bleed tool ticker */}
      <div className="relative z-[2]">
        <LogoMarquee />
      </div>

      {/* The ledger — content on the left, astronaut keeps a clear RIGHT lane */}
      <div className="skill-ledger container-x relative z-[2] mt-20 grid gap-10 lg:grid-cols-12 lg:gap-8">
        <div className="lg:col-span-3 lg:sticky lg:top-28 lg:self-start">
          <p className="font-mono text-xs text-muted">Front · Back · Data · Tools</p>
          <p className="mt-4 h-display text-3xl leading-tight text-ink lg:text-4xl">
            Everything I reach for to get a product <span className="grad-accent">from idea to deploy.</span>
          </p>
        </div>

        <div className="lg:col-span-6">
          {SKILL_GROUPS.map((group, i) => {
            return (
              <div
                key={group.name}
                data-cursor="hover"
                className="skill-row group grid gap-3 border-b border-line py-7 transition-colors duration-300 hover:border-line-strong md:grid-cols-[52px_180px_1fr] md:gap-6"
              >
                <span className="font-mono text-xs text-accent/70">0{i + 1}</span>
                <h3 className="h-display text-lg transition-colors group-hover:text-accent md:text-xl">
                  {group.name}
                </h3>
                <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1 text-sm text-muted">
                  {group.skills.map((skill, j) => (
                    <span key={skill} className="inline-flex items-center">
                      <span className="transition-colors group-hover:text-ink">{skill}</span>
                      {j < group.skills.length - 1 && <span className="mx-1.5 opacity-40">/</span>}
                    </span>
                  ))}
                </div>
                <span className="col-start-2 block h-px bg-accent/40 opacity-0 transition-opacity duration-300 group-hover:opacity-100 md:col-start-2"
                  aria-hidden="true"
                />
              </div>
            )
          })}
        </div>

        {/* Open right lane — the astronaut's path through Skills */}
        <div className="hidden lg:col-span-3" aria-hidden="true" />
      </div>
    </section>
  )
}