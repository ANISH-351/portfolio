import { useEffect, useRef } from 'react'
import gsap from '../lib/gsap'

/**
 * 3D tilt-on-hover card with a cursor-following glare highlight.
 * rotation follows the pointer, eased back to zero on leave.
 */
export default function TiltCard({ children, className = '', max = 7, glare = true }) {
  const el = useRef(null)
  const set = useRef(null)

  useEffect(() => {
    const node = el.current
    gsap.set(node, { transformPerspective: 900 })

    const toRX = gsap.quickTo(node, 'rotationX', { duration: 0.5, ease: 'power3' })
    const toRY = gsap.quickTo(node, 'rotationY', { duration: 0.5, ease: 'power3' })
    const toGX = glare ? gsap.quickTo(node, '--gx', { duration: 0.5, ease: 'power3' }) : null
    const toGY = glare ? gsap.quickTo(node, '--gy', { duration: 0.5, ease: 'power3' }) : null

    set.current = { toRX, toRY, toGX, toGY }

    // quickTo returns plain functions; their tweens die with the target node.
    return () => {
      gsap.killTweensOf(node)
    }
  }, [glare])

  const onMove = (e) => {
    if (!set.current) return
    const r = el.current.getBoundingClientRect()
    const px = (e.clientX - r.left) / r.width - 0.5
    const py = (e.clientY - r.top) / r.height - 0.5
    set.current.toRY(px * max * 2)
    set.current.toRX(-py * max * 2)
    if (glare) {
      set.current.toGX(px)
      set.current.toGY(py)
    }
  }

  const onLeave = () => {
    if (!set.current) return
    set.current.toRX(0)
    set.current.toRY(0)
  }

  return (
    <div
      ref={el}
      onMouseMove={onMove}
      onMouseLeave={onLeave}
      className={`tilt-card relative overflow-hidden will-transform ${className}`}
      style={glare ? ({ '--gx': 0, '--gy': 0 }) : undefined}
    >
      {glare && <div className="tilt-glare" aria-hidden="true" />}
      {children}
    </div>
  )
}