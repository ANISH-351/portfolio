import { useEffect, useRef } from 'react'
import gsap from '../../lib/gsap'
import { handleAnchorClick } from '../../lib/smoothScroll'

/**
 * Magnetic hover — the button leans toward the pointer and springs back on
 * leave. Renders an <a> (default) or a <button>. In-page "#id" links scroll
 * smoothly. The effect is skipped on touch screens and under reduced motion.
 */
export default function MagneticButton({
  as = 'a',
  href,
  onClick,
  className = '',
  strength = 0.32,
  children,
  ...rest
}) {
  const el = useRef(null)
  const quick = useRef(null)

  useEffect(() => {
    const node = el.current
    const enabled =
      window.matchMedia('(pointer: fine)').matches && !window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (!enabled) return undefined
    quick.current = {
      x: gsap.quickTo(node, 'x', { duration: 0.5, ease: 'power3' }),
      y: gsap.quickTo(node, 'y', { duration: 0.5, ease: 'power3' }),
    }
    return () => {
      quick.current = null
      gsap.killTweensOf(node)
    }
  }, [])

  const onMove = (e) => {
    if (!quick.current) return
    const r = el.current.getBoundingClientRect()
    quick.current.x((e.clientX - (r.left + r.width / 2)) * strength)
    quick.current.y((e.clientY - (r.top + r.height / 2)) * strength)
  }

  const onLeave = () => {
    if (!quick.current) return
    quick.current.x(0)
    quick.current.y(0)
  }

  const isButton = as === 'button'
  const Tag = isButton ? 'button' : 'a'
  const handleClick = onClick ?? (!isButton && href?.startsWith('#') ? handleAnchorClick : undefined)

  return (
    <Tag
      ref={el}
      href={isButton ? undefined : href}
      type={isButton ? 'button' : undefined}
      onClick={handleClick}
      onMouseMove={onMove}
      onMouseLeave={onLeave}
      className={`btn ${className}`}
      {...rest}
    >
      {children}
    </Tag>
  )
}
