import { Canvas } from '@react-three/fiber'
import { AdaptiveDpr } from '@react-three/drei'
import ContactBackground from './ContactBackground'

/**
 * Canvas wrapper for the contact 3D echo — same lazy-chunk strategy.
 */
export default function ContactScene({ frameloop = 'always' }) {
  return (
    <Canvas
      frameloop={frameloop}
      dpr={[1, 1.5]}
      camera={{ position: [0, 0, 7.5], fov: 45 }}
      gl={{ alpha: true, antialias: true, powerPreference: 'high-performance' }}
      style={{ background: 'transparent' }}
    >
      <AdaptiveDpr pixelated />
      <ContactBackground />
    </Canvas>
  )
}