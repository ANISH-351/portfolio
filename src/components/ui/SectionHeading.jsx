import { useRef } from 'react'
import gsap from '../../lib/gsap'
import { useScrollMotion } from '../../lib/motion'

/**
 * Section label + headline. Each word rises out of a mask as the heading
 * enters the viewport; the eyebrow and lead fade up after it.
 *   title  — plain words
 *   accent — trailing word(s) drawn in the nebula gradient
 */
export default function SectionHeading({ id, index, label, title, accent, lead, align = 'left', className = '' }) {
  const root = useRef(null)

  useScrollMotion(root, ({ motion }, el) => {
    if (!motion) return
    const trigger = { trigger: el, start: 'top 85%', once: true }
    gsap.fromTo(
      el.querySelectorAll('.sh-word'),
      { yPercent: 115, rotate: 4 },
      { yPercent: 0, rotate: 0, duration: 1.1, stagger: 0.07, ease: 'power4.out', scrollTrigger: trigger },
    )
    gsap.fromTo(
      el.querySelectorAll('.sh-fade'),
      { y: 18, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.9, stagger: 0.12, delay: 0.15, ease: 'power3.out', scrollTrigger: trigger },
    )
  })

  const words = title ? title.split(' ') : []
  const accentWords = accent ? accent.split(' ') : []
  const centered = align === 'center'

  return (
    <div ref={root} className={`${centered ? 'text-center' : ''} ${className}`}>
      <p className={`sh-fade eyebrow ${centered ? 'justify-center' : ''}`}>
        <span className="text-ink/60">{index}</span>
        <span>{label}</span>
      </p>
      <h2 id={id} className="mt-5 font-display text-[clamp(2.3rem,5.6vw,4.6rem)] font-bold leading-[0.98] tracking-[-0.035em]">
        {[...words.map((w) => ({ w, accent: false })), ...accentWords.map((w) => ({ w, accent: true }))].map(
          ({ w, accent: isAccent }, i) => (
            <span key={`${w}-${i}`} className="mr-[0.22em] inline-block overflow-hidden pb-[0.12em] -mb-[0.12em] align-bottom last:mr-0">
              <span className={`sh-word inline-block ${isAccent ? 'grad-text' : ''}`}>{w}</span>
            </span>
          ),
        )}
      </h2>
      {lead && (
        <p className={`sh-fade mt-5 max-w-md text-[15px] leading-relaxed text-muted ${centered ? 'mx-auto' : ''}`}>
          {lead}
        </p>
      )}
    </div>
  )
}
