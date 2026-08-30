import { useTheme } from '../theme/themeContext'
import useIsDesktop from '../hooks/useIsDesktop'
import usePrefersReducedMotion from '../hooks/usePrefersReducedMotion'
import GlowCursor from './GlowCursor'

/**
 * Reads resolved theme accent tokens off the document so the glow cursor's
 * colour always matches the active design tokens. getComputedStyle returns a
 * live value, so it's read at render time (re-runs on theme change).
 */
function readAccentTokens() {
  const s = typeof window !== 'undefined' ? getComputedStyle(document.documentElement) : null
  const get = (name, fallback) => (s ? s.getPropertyValue(name).trim() || fallback : fallback)
  return {
    accent: get('--accent', '#00e5ff'),
    accent3: get('--accent-3', '#5ef5ff'),
  }
}

/**
 * Site-wide neon glow cursor (react-bits GlowCursor). Mounted once as a
 * fixed, pointer-transparent overlay so it follows the pointer everywhere,
 * above all content. Only rendered on real pointers; hidden under reduced
 * motion and on touch devices. Blend mode adapts to the theme so the trail
 * stays visible on both dark and light backgrounds.
 */
export default function CustomCursor() {
  const enabled = useIsDesktop('(pointer: fine)')
  const reduced = usePrefersReducedMotion()
  const { theme } = useTheme()

  if (!enabled || reduced) return null

  const isLight = theme === 'light'
  const tokens = readAccentTokens()

  return (
    <div
      className="pointer-events-none fixed inset-0 z-[98]"
      aria-hidden="true"
    >
      <GlowCursor
        color={tokens.accent}
        secondaryColor={tokens.accent3}
        trailLength={38}
        trailWidth={7}
        glowIntensity={2}
        glowSpread={1.3}
        brightness={1.3}
        blendMode={isLight ? 'multiply' : 'screen'}
      />
    </div>
  )
}
