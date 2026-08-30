import { useEffect, useState } from 'react'

/**
 * True only when the environment supports the passed media query.
 * Used to enable heavy 3D scenes only on real desktop pointers.
 */
export default function useIsDesktop(query = '(min-width: 1024px) and (pointer: fine)') {
  const [matches, setMatches] = useState(
    typeof window !== 'undefined' && window.matchMedia?.(query).matches,
  )

  useEffect(() => {
    if (!window.matchMedia) return undefined
    const mql = window.matchMedia(query)
    const update = () => setMatches(mql.matches)
    mql.addEventListener('change', update)
    return () => mql.removeEventListener('change', update)
  }, [query])

  return matches
}