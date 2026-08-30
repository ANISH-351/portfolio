import { useEffect, useState } from 'react'

/**
 * Reports whether `ref.current` is on screen (IntersectionObserver).
 * Used to pause off-screen WebGL frameloops for performance.
 */
export default function useInView(ref, threshold = 0) {
  const [inView, setInView] = useState(false)

  useEffect(() => {
    const el = ref.current
    if (!el || typeof IntersectionObserver === 'undefined') {
      setInView(true)
      return undefined
    }
    const io = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { threshold })
    io.observe(el)
    return () => io.disconnect()
  }, [ref, threshold])

  return inView
}