import { useEffect, useRef } from 'react'
import gsap from '../lib/gsap'

/**
 * Magnetic hover — the element gently pulls toward the cursor and
 * springs back on leave. Renders an <a> or <button> via `as`.
 */
export default function MagneticButton({
  as = 'a',
  href,
  onClick,
  className = '',
  strength = 0.35,
  children,
  ...rest
}) {
  const el = useRef(null)
  const q = useRef(null)

  useEffect(() => {
    const node = el.current
    q.current = {
      x: gsap.quickTo(node, 'x', { duration: 0.5, ease: 'power3' }),
      y: gsap.quickTo(node, 'y', { duration: 0.5, ease: 'power3' }),
    }
    // quickTo returns a plain function (its tween lives on `func.tween`),
    // so kill cleanup happens through the target node.
    return () => {
      gsap.killTweensOf(node)
    }
  }, [])

  const onMove = (e) => {
    if (!q.current) return
    const r = el.current.getBoundingClientRect()
    q.current.x((e.clientX - (r.left + r.width / 2)) * strength)
    q.current.y((e.clientY - (r.top + r.height / 2)) * strength)
  }

  const onLeave = () => {
    if (!q.current) return
    q.current.x(0)
    q.current.y(0)
  }

  const Base = as === 'button' ? 'button' : 'a'

  return (
    <Base
      ref={el}
      href={href}
      onClick={onClick}
      className={`inline-flex items-center justify-center gap-2 will-transform transition-colors ${className}`}
      onMouseMove={onMove}
      onMouseLeave={onLeave}
      {...(as === 'button' ? { type: 'button' } : {})}
      {...rest}
    >
      {children}
    </Base>
  )
}