import { useRef } from 'react'
import gsap from '../../lib/gsap'
import { parseStat, revealEach, useScrollMotion } from '../../lib/motion'
import { ABOUT_LINES, ABOUT_STATS, HERO } from '../../data/content'
import portrait from '../../assets/profile.png'
import portraitAlt from '../../assets/profile2.png'
import HeroPhotoGlitch from '../ui/HeroPhotoGlitch'

function countUp(el, stat, vars) {
  const parsed = parseStat(stat.value)
  if (!parsed) return null
  const state = { v: 0 }
  return gsap.fromTo(
    state,
    { v: 0 },
    {
      v: parsed.value,
      ease: 'power2.out',
      ...vars,
      onUpdate: () => {
        el.textContent = `${state.v.toFixed(parsed.decimals)}${parsed.suffix}`
      },
    },
  )
}

/**
 * About — the first stop. Desktop: the section pins and each statement line
 * lights up in turn as you scroll, while the astronaut turns beside it.
 * Smaller screens: lines simply rise in. Reduced motion: shown as-is.
 */
export default function About() {
  const root = useRef(null)

  useScrollMotion(root, ({ pin, motion }, el) => {
    const lines = el.querySelectorAll('.about-line')
    const statValues = [...el.querySelectorAll('.stat-value')]
    const card = el.querySelector('.crew-card')
    if (!motion) return

    gsap.fromTo(
      card,
      { y: 90, opacity: 0, rotateX: 16, transformPerspective: 1100 },
      {
        y: 0,
        opacity: 1,
        rotateX: 0,
        duration: 1.3,
        ease: 'power3.out',
        clearProps: 'transform',
        scrollTrigger: { trigger: el, start: 'top 75%', once: true },
      },
    )

    if (pin) {
      const tl = gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: { trigger: el, start: 'top top', end: '+=140%', pin: true, scrub: 0.8, anticipatePin: 1 },
      })
      tl.fromTo(lines, { opacity: 0.16, y: 14 }, { opacity: 1, y: 0, duration: 1, stagger: 0.55 })
      tl.fromTo(el.querySelectorAll('.stat'), { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.8, stagger: 0.2 }, '-=0.6')
      statValues.forEach((valueEl, i) => {
        const tween = countUp(valueEl, ABOUT_STATS[i], { duration: 1.2 })
        if (tween) tl.add(tween, '<')
      })
      tl.to({}, { duration: 0.4 }) // short hold before the pin releases
      return
    }

    revealEach(lines, { y: 30, duration: 0.9, start: 'top 90%' })
    revealEach(el.querySelectorAll('.stat'), { y: 24, duration: 0.8 })
    statValues.forEach((valueEl, i) => {
      countUp(valueEl, ABOUT_STATS[i], {
        duration: 1.6,
        scrollTrigger: { trigger: valueEl, start: 'top 92%', once: true },
      })
    })
  })

  return (
    <section
      id="about"
      ref={root}
      tabIndex={-1}
      aria-labelledby="about-title"
      className="relative flex min-h-[100svh] items-center py-28 lg:py-20"
    >
      <div className="container-x grid items-center gap-12 lg:grid-cols-12 lg:gap-10">
        {/* Crew card — portrait + intro */}
        <figure className="crew-card glass mx-auto w-full max-w-sm overflow-hidden lg:col-span-4 lg:mx-0">
          <div className="relative flex justify-center bg-[radial-gradient(ellipse_at_50%_100%,rgba(139,92,246,0.35),transparent_70%)] pt-8">
            <span className="absolute left-5 top-5 font-mono text-[10px] uppercase tracking-[0.3em] text-dim">
              Crew · 01
            </span>
            <HeroPhotoGlitch
              primary={portrait}
              secondary={portraitAlt}
              imgClassName="block h-[min(44svh,400px)] w-auto object-cover object-[center_12%]"
            />
          </div>
          <figcaption className="border-t border-line px-6 py-5">
            <p className="font-orbit text-base font-semibold tracking-[0.35em] text-ink">{HERO.name}</p>
            <p className="mt-2 text-sm leading-relaxed text-muted">{HERO.intro}</p>
          </figcaption>
        </figure>

        {/* Statement */}
        <div className="lg:col-span-6">
          <p className="eyebrow">
            <span className="text-ink/60">01</span>
            <span>About</span>
          </p>
          <h2 id="about-title" className="sr-only">
            About
          </h2>

          <div className="mt-7 space-y-3">
            {ABOUT_LINES.map((line, i) => {
              const isLast = i === ABOUT_LINES.length - 1
              return (
                <p
                  key={line}
                  className={`about-line ${
                    isLast
                      ? 'pt-2 text-[15px] leading-relaxed text-muted md:text-base'
                      : 'font-display text-[clamp(1.25rem,1.75vw,1.6rem)] font-medium leading-snug tracking-tight text-ink'
                  }`}
                >
                  {line}
                </p>
              )
            })}
          </div>

          <dl className="mt-10 grid grid-cols-3 gap-3">
            {ABOUT_STATS.map((stat) => (
              <div key={stat.label} className="stat glass flex flex-col-reverse rounded-2xl px-4 py-5">
                <dt className="mt-2 font-mono text-[10px] uppercase leading-snug tracking-[0.18em] text-muted">
                  {stat.label}
                </dt>
                <dd className="font-display text-[clamp(1.8rem,3.4vw,2.8rem)] font-bold leading-none text-ink">
                  <span className="sr-only">{stat.value}</span>
                  <span className="stat-value" aria-hidden="true">
                    {stat.value}
                  </span>
                </dd>
              </div>
            ))}
          </dl>
        </div>

        {/* Open lane on the right — the astronaut floats here (WebGL) */}
        <div className="hidden lg:col-span-2 lg:block" aria-hidden="true" />
      </div>
    </section>
  )
}
