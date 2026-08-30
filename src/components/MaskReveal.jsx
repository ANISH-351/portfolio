import { useEffect, useRef } from 'react'
import gsap from '../lib/gsap'

/**
 * Scroll-triggered masked line reveal — the content clips inside an
 * overflow-hidden wrapper and slides up into place (fade + slide + rotate).
 * `inline` renders words side-by-side (for headlines); default is block.
 */
export default function MaskReveal({
  children,
  className = '',
  innerClassName = '',
  delay = 0,
  start = 'top 88%',
  inline = false,
}) {
  const root = useRef(null)

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.fromTo(
        root.current.querySelector('.mr-inner'),
        { yPercent: 118, rotate: 2 },
        {
          yPercent: 0,
          rotate: 0,
          duration: 1,
          ease: 'power4.out',
          delay,
          scrollTrigger: { trigger: root.current, start },
        },
      )
    }, root)
    return () => ctx.revert()
  }, [delay, start])

  return (
    <span ref={root} className={`overflow-hidden ${inline ? 'inline-block' : 'block'} ${className}`}>
      <span className={`mr-inner block will-transform pb-[0.14em] -mb-[0.14em] ${innerClassName}`}>
        {children}
      </span>
    </span>
  )
}