import { useRef } from 'react'
import { ScrollTrigger } from '../../lib/gsap'
import { revealEach, useScrollMotion } from '../../lib/motion'
import { scrollStore } from '../../lib/scrollStore'
import { ACCENT_COLORS, SKILLS_COPY, SKILL_GROUPS } from '../../data/content'
import SectionHeading from '../ui/SectionHeading'

/**
 * Skills — the orbital system. Each group is one orbit around the glowing
 * core (WebGL, right). Desktop: the section pins and the groups light up one
 * after another (row + orbit together). Smaller screens: the group crossing
 * the middle of the screen lights up. Every skill stays readable throughout.
 */
export default function Skills() {
  const root = useRef(null)

  useScrollMotion(root, ({ pin, motion }, el) => {
    const rows = [...el.querySelectorAll('.skill-row')]
    let current = -2
    const setActive = (i) => {
      if (i === current) return
      current = i
      scrollStore.skillActive = i
      rows.forEach((row, j) => row.classList.toggle('is-active', j === i))
    }

    const triggers = []
    if (pin) {
      el.classList.add('skills-pinned')
      setActive(0)
      triggers.push(
        ScrollTrigger.create({
          trigger: el,
          start: 'top top',
          end: () => `+=${window.innerHeight * 1.8}`,
          pin: true,
          anticipatePin: 1,
          onUpdate: (self) => setActive(Math.min(rows.length - 1, Math.floor(self.progress * rows.length))),
        }),
      )
    } else {
      rows.forEach((row, i) => {
        triggers.push(
          ScrollTrigger.create({
            trigger: row,
            start: 'top 60%',
            end: 'bottom 60%',
            onToggle: (self) => self.isActive && setActive(i),
          }),
        )
      })
    }

    if (motion) revealEach(rows, { y: 28, duration: 0.8, start: 'top 92%' })

    return () => {
      el.classList.remove('skills-pinned')
      rows.forEach((row) => row.classList.remove('is-active'))
      scrollStore.skillActive = -1
      triggers.forEach((t) => t.kill())
    }
  })

  return (
    <section
      id="skills"
      ref={root}
      tabIndex={-1}
      aria-labelledby="skills-title"
      className="relative flex min-h-[100svh] items-center py-28 lg:py-16"
    >
      <div className="container-x grid gap-12 lg:grid-cols-12">
        <div className="lg:col-span-6">
          <SectionHeading
            id="skills-title"
            index="02"
            label="Skills"
            title="The stack I"
            accent="ship"
            lead={SKILLS_COPY.lead}
            className="[&_h2]:text-[clamp(2.3rem,4.4vw,3.7rem)]"
          />

          <ol className="mt-7 space-y-1">
            {SKILL_GROUPS.map((group, i) => (
              <li
                key={group.name}
                className="skill-row grid gap-1 rounded-xl border border-transparent px-4 py-2.5 sm:grid-cols-[11.5rem_1fr] sm:gap-4"
                style={{ '--accent': ACCENT_COLORS[group.accent] }}
              >
                <div className="flex items-baseline gap-3">
                  <span className="font-mono text-[11px] text-dim" aria-hidden="true">
                    {String(i + 1).padStart(2, '0')}
                  </span>
                  <h3 className="skill-name font-display text-[15px] font-semibold text-ink transition-colors duration-300 md:text-base">
                    {group.name}
                  </h3>
                </div>
                <ul className="skill-list flex flex-wrap gap-x-1 gap-y-0.5 pl-8 text-sm leading-relaxed text-muted transition-colors duration-300 sm:pl-0">
                  {group.skills.map((skill, j) => (
                    <li key={skill} className="inline-flex items-center">
                      {skill}
                      {j < group.skills.length - 1 && (
                        <span className="mx-1.5 opacity-40" aria-hidden="true">
                          /
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ol>
        </div>

        {/* Open lane — the orbital system renders here (WebGL) */}
        <div className="hidden lg:col-span-6 lg:block" aria-hidden="true" />
      </div>
    </section>
  )
}
