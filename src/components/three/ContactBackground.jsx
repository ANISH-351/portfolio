import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Float, Sparkles } from '@react-three/drei'
import { useTheme } from '../../theme/themeContext'

/**
 * Contact footer background: a subtle echo of the hero — three slowly
 * rotating torus rings. Very light (no distort, few primitives) since it
 * sits behind the closing statement. Palettes adapt to the active theme.
 */
export default function ContactBackground() {
  const { theme } = useTheme()
  const isLight = theme === 'light'

  const group = useRef(null)

  const palette = useMemo(
    () =>
      isLight
        ? {
            ringA: '#0094d9',
            ringB: '#17b6ea',
            ringC: '#0077b3',
            sparkle: '#17b6ea',
          }
        : {
            ringA: '#00e5ff',
            ringB: '#5ef5ff',
            ringC: '#00bfff',
            sparkle: '#5ef5ff',
          },
    [isLight],
  )

  useFrame((state) => {
    const t = state.clock.elapsedTime
    group.current.rotation.z = t * 0.1
    group.current.rotation.x = Math.sin(t * 0.2) * 0.2
  })

  return (
    <group ref={group}>
      <Float speed={1.2} rotationIntensity={0.2} floatIntensity={0.6}>
        <mesh rotation={[Math.PI / 2.6, 0, 0]}>
          <torusGeometry args={[1.5, 0.012, 8, 96]} />
          <meshBasicMaterial color={palette.ringA} transparent opacity={isLight ? 0.4 : 0.6} />
        </mesh>
        <mesh rotation={[Math.PI / 2.2, 0.4, 0]}>
          <torusGeometry args={[2.05, 0.008, 8, 96]} />
          <meshBasicMaterial color={palette.ringB} transparent opacity={isLight ? 0.3 : 0.45} />
        </mesh>
        <mesh rotation={[Math.PI / 1.85, -0.3, 0]}>
          <torusGeometry args={[1.1, 0.008, 8, 96]} />
          <meshBasicMaterial color={palette.ringC} transparent opacity={isLight ? 0.28 : 0.4} />
        </mesh>
      </Float>
      <Sparkles count={90} scale={[12, 7, 5]} size={2} speed={0.3} opacity={isLight ? 0.25 : 0.4} color={palette.sparkle} />
    </group>
  )
}