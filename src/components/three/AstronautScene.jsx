import { Suspense, memo } from 'react'
import { Canvas } from '@react-three/fiber'
import { AdaptiveDpr, Sparkles, Stars } from '@react-three/drei'
import Astronaut from './Astronaut'

/* three 0.185+ deprecates THREE.Clock in favour of THREE.Timer, but
   @react-three/fiber 9 still constructs its render clock via `new
   THREE.Clock()`. That triggers one benign console.warn per Canvas commit.
   There is no manual Clock in our code to remove, so swallow ONLY that exact
   deprecation notice (installed once; never hides real errors). */
let clockFilterInstalled = false
function suppressClockDeprecation() {
  if (clockFilterInstalled) return
  clockFilterInstalled = true
  const original = console.warn
  console.warn = (...args) => {
    if (typeof args[0] === 'string' && args[0].includes('THREE.Clock') && args[0].includes('deprecated')) {
      return
    }
    original(...args)
  }
}

/* Resolved neon accent so the sparkles/lights match the active theme. */
function readAccent() {
  const s = typeof window !== 'undefined' ? getComputedStyle(document.documentElement) : null
  const get = (name, fallback) => (s ? s.getPropertyValue(name).trim() || fallback : fallback)
  return { accent: get('--accent', '#00e5ff') }
}

/**
 * Full-viewport R3F canvas for the travelling astronaut + starfield.
 * Transparent over the page background; frameloop can be paused when the
 * journey range is off-screen. Lazy-chunked from the static layer.
 */
function AstronautScene({ active = true }) {
  const { accent } = readAccent()

  suppressClockDeprecation()

  return (
    <Canvas
      frameloop={active ? 'always' : 'never'}
      dpr={[1, 1.5]}
      camera={{ position: [0, 0, 8], fov: 50 }}
      gl={{ alpha: true, antialias: true, powerPreference: 'high-performance' }}
      style={{ background: 'transparent' }}
    >
      <AdaptiveDpr pixelated />

      {/* Ambient space atmos */}
      <Stars radius={90} depth={50} count={1400} factor={3.5} saturation={0} fade speed={0.4} />
      <Sparkles
        count={110}
        scale={[16, 10, 6]}
        size={2.2}
        speed={0.35}
        opacity={0.5}
        color={accent}
        position={[0, 0, -2]}
      />

      {/* Lights that flatter the astronaut's surfaces on both themes */}
      <ambientLight intensity={0.7} />
      <directionalLight position={[5, 6, 5]} intensity={1.1} />
      <directionalLight position={[-5, -3, -4]} intensity={0.4} color={accent} />
      <pointLight position={[0, 2, 4]} intensity={0.6} color={accent} />

      <Suspense fallback={null}>
        <Astronaut />
      </Suspense>
    </Canvas>
  )
}

export default memo(AstronautScene)
