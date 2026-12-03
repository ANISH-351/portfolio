import { useRef } from 'react'
import { FiArrowUpRight, FiFileText, FiGithub, FiLinkedin, FiMail, FiMapPin, FiPhone } from 'react-icons/fi'
import { revealEach, useScrollMotion } from '../../lib/motion'
import { CONTACT } from '../../data/content'
import MagneticButton from '../ui/MagneticButton'
import SectionHeading from '../ui/SectionHeading'

/**
 * Contact — the final stop. The camera settles above a planet while the sun
 * rises over its rim (WebGL). One clear call to action, plus every way to
 * reach out. LinkedIn / résumé buttons appear once they're set in content.js.
 */
export default function Contact() {
  const root = useRef(null)
  const words = CONTACT.tagline.split(' ')

  useScrollMotion(root, ({ motion }, el) => {
    if (!motion) return
    revealEach(el.querySelectorAll('.contact-reveal'), { y: 36, duration: 1, start: 'top 92%' })
  })

  const rows = [
    { label: 'Email', value: CONTACT.email, href: `mailto:${CONTACT.email}`, Icon: FiMail },
    { label: 'Phone', value: CONTACT.phone, href: `tel:${CONTACT.phone.replace(/\s/g, '')}`, Icon: FiPhone },
    { label: 'Location', value: CONTACT.location, href: null, Icon: FiMapPin },
  ]

  return (
    <section
      id="contact"
      ref={root}
      tabIndex={-1}
      aria-labelledby="contact-title"
      className="relative flex min-h-[100svh] flex-col justify-center pt-32 pb-20"
    >
      <div className="container-x">
        <SectionHeading
          id="contact-title"
          index="06"
          label="Contact"
          title={words.slice(0, -1).join(' ')}
          accent={words[words.length - 1]}
          align="center"
          className="[&_h2]:text-[clamp(2.8rem,8.5vw,7rem)]"
        />

        <div className="contact-reveal mt-10 flex flex-wrap items-center justify-center gap-4">
          <MagneticButton href={`mailto:${CONTACT.email}`} className="btn-primary px-8 py-4 text-base">
            Say hello <span aria-hidden="true">→</span>
          </MagneticButton>
          <MagneticButton href={CONTACT.github} target="_blank" rel="noopener noreferrer" className="btn-ghost">
            <FiGithub aria-hidden="true" /> GitHub <FiArrowUpRight aria-hidden="true" />
            <span className="sr-only">(opens in a new tab)</span>
          </MagneticButton>
          {CONTACT.linkedin && (
            <MagneticButton href={CONTACT.linkedin} target="_blank" rel="noopener noreferrer" className="btn-ghost">
              <FiLinkedin aria-hidden="true" /> LinkedIn <FiArrowUpRight aria-hidden="true" />
              <span className="sr-only">(opens in a new tab)</span>
            </MagneticButton>
          )}
          {CONTACT.resume && (
            <MagneticButton href={CONTACT.resume} download className="btn-ghost">
              <FiFileText aria-hidden="true" /> Résumé
            </MagneticButton>
          )}
        </div>

        <ul className="mx-auto mt-14 grid max-w-4xl gap-3 sm:grid-cols-3">
          {rows.map(({ label, value, href, Icon }) => {
            const body = (
              <>
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-line bg-white/[0.04] text-cyan">
                  <Icon aria-hidden="true" />
                </span>
                <span className="min-w-0">
                  <span className="block font-mono text-[10px] uppercase tracking-[0.28em] text-dim">{label}</span>
                  <span className="mt-1 block truncate text-[15px] text-ink">{value}</span>
                </span>
              </>
            )
            return (
              <li key={label} className="contact-reveal">
                {href ? (
                  <a href={href} className="glass glass-hover flex items-center gap-4 rounded-2xl px-5 py-4">
                    {body}
                  </a>
                ) : (
                  <div className="glass flex items-center gap-4 rounded-2xl px-5 py-4">{body}</div>
                )}
              </li>
            )
          })}
        </ul>
      </div>
    </section>
  )
}
