import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { AdditiveBlending, MathUtils } from 'three'
import { rng } from './noise'
import { makeCloudTexture } from './textures'

const TINTS = ['#8b5cf6', '#ec4899', '#22d3ee', '#6366f1', '#c026d3']

/* Huge, far-away clouds that colour the whole sky. */
const AMBIENT = [
  { position: [-70, 22, -300], scale: 150, color: '#6d28d9', opacity: 0.2 },
  { position: [80, -30, -230], scale: 120, color: '#0e7490', opacity: 0.16 },
  { position: [40, 46, -430], scale: 170, color: '#be185d', opacity: 0.14 },
  { position: [-55, -40, -110], scale: 110, color: '#4c1d95', opacity: 0.16 },
  { position: [10, -8, -560], scale: 220, color: '#7c3aed', opacity: 0.14 },
]

/* The nebula the camera drifts through during the Projects section. */
function buildProjectClouds(count, seed) {
  const rand = rng(seed)
  return Array.from({ length: count }, (_, i) => ({
    position: [(rand() - 0.5) * 30 + (i % 2 ? 9 : -9), (rand() - 0.5) * 16, -146 - rand() * 46],
    scale: 16 + rand() * 20,
    color: TINTS[i % TINTS.length],
    opacity: 0.2 + rand() * 0.2,
    rotation: rand() * Math.PI * 2,
    spin: (rand() - 0.5) * 0.04,
    texture: i % 3,
  }))
}

/**
 * Nebula clouds as camera-facing sprites (cheap: one texture lookup per
 * pixel). Clouds fade out as the camera gets close, so flying through them
 * never shows a flat edge.
 */
export default function Nebula({ count, reduced }) {
  const textures = useMemo(() => [makeCloudTexture(3), makeCloudTexture(8), makeCloudTexture(21)], [])
  const clouds = useMemo(() => buildProjectClouds(count, 5), [count])
  const refs = useRef([])

  useEffect(() => () => textures.forEach((t) => t.dispose()), [textures])

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05)
    const cam = state.camera.position
    clouds.forEach((cloud, i) => {
      const sprite = refs.current[i]
      if (!sprite) return
      const d = sprite.position.distanceTo(cam)
      const fade = MathUtils.smoothstep(d, cloud.scale * 0.22, cloud.scale * 0.75)
      sprite.material.opacity = cloud.opacity * fade
      sprite.visible = fade > 0.001
      if (!reduced) sprite.material.rotation += cloud.spin * dt
    })
  })

  return (
    <group>
      {AMBIENT.map((cloud, i) => (
        <sprite key={`amb-${i}`} position={cloud.position} scale={[cloud.scale, cloud.scale, 1]}>
          <spriteMaterial
            map={textures[i % 3]}
            color={cloud.color}
            transparent
            opacity={cloud.opacity}
            depthWrite={false}
            blending={AdditiveBlending}
            rotation={i * 1.3}
          />
        </sprite>
      ))}
      {clouds.map((cloud, i) => (
        <sprite
          key={`proj-${i}`}
          ref={(el) => {
            refs.current[i] = el
          }}
          position={cloud.position}
          scale={[cloud.scale, cloud.scale, 1]}
        >
          <spriteMaterial
            map={textures[cloud.texture]}
            color={cloud.color}
            transparent
            opacity={cloud.opacity}
            depthWrite={false}
            blending={AdditiveBlending}
            rotation={cloud.rotation}
          />
        </sprite>
      ))}
    </group>
  )
}
