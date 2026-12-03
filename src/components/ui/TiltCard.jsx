import { useEffect, useRef } from 'react'
import gsap from '../../lib/gsap'

/**
 * 3D tilt-on-hover with a glare highlight that follows the pointer. Mouse /
 * trackpad only, and off under reduced motion.
 */
export default function TiltCard({ children, className = '', max = 6, as: Tag = 'div', ...rest }) {
  const el = useRef(null)
  const set = useRef(null)

  useEffect(() => {
    const node = el.current
    const enabled =
      window.matchMedia('(pointer: fine)').matches && !window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (!enabled) return undefined
    gsap.set(node, { transformPerspective: 1000 })
    set.current = {
      rx: gsap.quickTo(node, 'rotationX', { duration: 0.6, ease: 'power3' }),
      ry: gsap.quickTo(node, 'rotationY', { duration: 0.6, ease: 'power3' }),
      gx: gsap.quickTo(node, '--gx', { duration: 0.5, ease: 'power3' }),
      gy: gsap.quickTo(node, '--gy', { duration: 0.5, ease: 'power3' }),
    }
    return () => {
      set.current = null
      gsap.killTweensOf(node)
    }
  }, [])

  const onMove = (e) => {
    if (!set.current) return
    const r = el.current.getBoundingClientRect()
    const px = (e.clientX - r.left) / r.width - 0.5
    const py = (e.clientY - r.top) / r.height - 0.5
    set.current.ry(px * max * 2)
    set.current.rx(-py * max * 2)
    set.current.gx(px)
    set.current.gy(py)
  }

  const onLeave = () => {
    if (!set.current) return
    set.current.rx(0)
    set.current.ry(0)
  }

  return (
    <Tag
      ref={el}
      onMouseMove={onMove}
      onMouseLeave={onLeave}
      className={`tilt-card relative ${className}`}
      style={{ '--gx': 0, '--gy': 0 }}
      {...rest}
    >
      <div className="tilt-glare" aria-hidden="true" />
      {children}
    </Tag>
  )
}
