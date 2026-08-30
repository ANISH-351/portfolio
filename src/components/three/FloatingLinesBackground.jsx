import { useRef } from 'react'
import { useTheme } from '../../theme/themeContext'
import useInView from '../../hooks/useInView'
import FloatingLines from './FloatingLines'

/**
 * Reads resolved theme tokens (--bg and the accent ladder) off the document,
 * so the WebGL background is always driven by the same design tokens the rest
 * of the site uses — dark and light get their own proper palette instead of
 * the dark one bleeding into light mode. getComputedStyle returns a live
 * value, so it's read at render time (re-runs on theme change).
 */
function readTokens() {
  const s = typeof window !== 'undefined' ? getComputedStyle(document.documentElement) : null
  const get = (name, fallback) => (s ? s.getPropertyValue(name).trim() || fallback : fallback)
  return {
    bg: get('--bg', '#06070b'),
    accent: get('--accent', '#00e5ff'),
    accent2: get('--accent-2', '#00bfff'),
    accent3: get('--accent-3', '#5ef5ff'),
  }
}

export default function FloatingLinesBackground({ className = '' }) {
  const { theme } = useTheme()
  const ref = useRef(null)
  const inView = useInView(ref)

  const isLight = theme === 'light'
  const tokens = readTokens()

  return (
    <div ref={ref} className={className}>
      <FloatingLines
        linesGradient={[tokens.accent, tokens.accent3, tokens.accent2]}
        backgroundColor={tokens.bg}
        lightMode={false}
        transparent={isLight}
        mixBlendMode={isLight ? 'multiply' : 'screen'}
        playing={inView}
        animationSpeed={0.8}
      />
    </div>
  )
}
