import { Suspense, lazy, useEffect, useRef } from 'react'
import gsap from '../lib/gsap'
import { CONTACT } from '../data/content'
import useIsDesktop from '../hooks/useIsDesktop'
import useInView from '../hooks/useInView'
import MagneticButton from './MagneticButton'
import MaskReveal from './MaskReveal'

const ContactScene = lazy(() => import('./three/ContactScene'))

/**
 * Contact — oversized underlined rows for each way to reach out, the closing
 * statement with a masked word-reveal, magnetic CTAs, and a quiet echo of
 * the hero's 3D background. Footer strip lives at the bottom.
 */
export default function Contact() {
  const section = useRef(null)
  const bgRef = useRef(null)
  const bgInView = useInView(bgRef)
  const isDesktop = useIsDesktop()

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.utils.toArray('.contact-row').forEach((row, i) => {
        gsap.fromTo(
          row,
          { y: 30, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.8,
            delay: i * 0.1,
            ease: 'power3.out',
            scrollTrigger: { trigger: row, start: 'top 92%' },
          },
        )
      })
    }, section)
    return () => ctx.revert()
  }, [])

  const words = CONTACT.tagline.split(' ')

  return (
    <section id="contact" ref={section} className="relative overflow-hidden">
      {/* Echo of the hero 3D background (desktop only) */}
      <div ref={bgRef} className="pointer-events-none absolute inset-0 z-0">
        {isDesktop ? (
          <Suspense fallback={null}>
            <ContactScene frameloop={bgInView ? 'always' : 'never'} />
          </Suspense>
        ) : (
          <div
            className="glow-disc absolute left-1/2 top-1/2 h-[60vmin] w-[60vmin] -translate-x-1/2 -translate-y-1/2"
            style={{ opacity: 'var(--blob-opacity)' }}
            aria-hidden="true"
          />
        )}
      </div>

      {/* Vignette */}
      <div
        className="pointer-events-none absolute inset-0 z-[1]"
        style={{ background: 'radial-gradient(ellipse at center, transparent 30%, var(--vignette) 86%)' }}
        aria-hidden="true"
      />

      <div className="relative z-[2] px-6 pt-[clamp(6rem,16vw,11rem)] md:px-10">
        <div className="container-x">
          <p className="mb-10 font-mono text-[11px] uppercase tracking-[0.3em] text-accent">05 — Contact</p>

          {/* Closing statement — masked word reveal, astronaut lanes on the right */}
          <h2 className="h-display max-w-4xl text-[clamp(2.5rem,9vw,8rem)] leading-[0.98]">
            {words.map((word, i) => (
              <MaskReveal key={`${word}-${i}`} delay={i * 0.05} inline>
                <span className={`mr-[0.22em] inline-block ${i >= words.length - 1 ? 'grad-accent' : ''}`}>
                  {word}
                </span>
              </MaskReveal>
            ))}
          </h2>

          {/* Contact rows — giant underlined links */}
          <div className="contact-list mt-16 border-t border-line md:mt-20">
            <div className="contact-row group flex flex-col gap-2 border-b border-line py-6 transition-colors duration-300 hover:border-accent/50 sm:flex-row sm:items-baseline sm:justify-between">
              <span className="font-mono text-[11px] uppercase tracking-[0.3em] text-muted">Email</span>
              <a
                href={`mailto:${CONTACT.email}`}
                className="h-display text-lg text-ink transition-colors group-hover:text-accent sm:text-2xl md:text-3xl"
              >
                {CONTACT.email}
              </a>
            </div>
            <div className="contact-row group flex flex-col gap-2 border-b border-line py-6 transition-colors duration-300 hover:border-accent/50 sm:flex-row sm:items-baseline sm:justify-between">
              <span className="font-mono text-[11px] uppercase tracking-[0.3em] text-muted">Phone</span>
              <a
                href={`tel:${CONTACT.phone.replace(/\s/g, '')}`}
                className="h-display text-lg text-ink transition-colors group-hover:text-accent sm:text-2xl md:text-3xl"
              >
                {CONTACT.phone}
              </a>
            </div>
            <div className="contact-row group flex flex-col gap-2 border-b border-line py-6 transition-colors duration-300 hover:border-accent/50 sm:flex-row sm:items-baseline sm:justify-between">
              <span className="font-mono text-[11px] uppercase tracking-[0.3em] text-muted">Location</span>
              <span className="h-display text-lg text-ink transition-colors group-hover:text-accent sm:text-2xl md:text-3xl">
                {CONTACT.location}
              </span>
            </div>
          </div>

          {/* Magnetic CTAs */}
          <div className="mt-14 flex flex-wrap items-center gap-4">
            <MagneticButton
              href={`mailto:${CONTACT.email}`}
              className="rounded-full bg-accent px-8 py-4 text-sm font-semibold text-bg shadow-glow transition-colors hover:bg-accent-3 hover:text-bg"
            >
              Say hello <span aria-hidden="true">→</span>
            </MagneticButton>
            <MagneticButton
              href={CONTACT.github}
              target="_blank"
              rel="noreferrer"
              className="rounded-full border border-line px-8 py-4 text-sm font-semibold text-ink transition-colors hover:border-accent/60 hover:text-accent"
            >
              GitHub <span aria-hidden="true">↗</span>
            </MagneticButton>
          </div>
        </div>
      </div>

      {/* Footer strip */}
      <footer className="relative z-[2] mt-[clamp(5rem,12vw,9rem)] border-t border-line px-6 py-8">
        <div className="container-x flex flex-col items-center justify-between gap-3 text-center text-xs text-muted sm:flex-row sm:text-left">
          <p className="h-display text-sm text-ink">© {new Date().getFullYear()} ANISH.</p>
          <p className="font-mono">Crafted with React · GSAP · Three.js</p>
          <p>
            <a href={CONTACT.github} target="_blank" rel="noreferrer" className="link-line text-ink/80 hover:text-ink">
              @{CONTACT.githubHandle}
            </a>
          </p>
        </div>
      </footer>
    </section>
  )
}