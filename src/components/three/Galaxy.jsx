import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { AdditiveBlending, BufferGeometry, Color, Float32BufferAttribute } from 'three'
import { createGlowPointsMaterial } from './materials'
import { rng } from './noise'
import { getGlowTexture } from './textures'

const INNER = new Color('#ffd6f0')
const MID = new Color('#c084fc')
const OUTER = new Color('#38bdf8')

function buildGalaxy(count, seed) {
  const rand = rng(seed)
  const branches = 4
  const spin = 3.4
  const positions = new Float32Array(count * 3)
  const colors = new Float32Array(count * 3)
  const sizes = new Float32Array(count)
  const phases = new Float32Array(count)
  const color = new Color()

  for (let i = 0; i < count; i += 1) {
    const r = Math.pow(rand(), 1.35)
    const branch = ((i % branches) / branches) * Math.PI * 2
    const angle = branch + r * spin
    const spread = 0.28 * (0.25 + r)
    const jitter = () => Math.pow(rand(), 2.6) * (rand() < 0.5 ? 1 : -1) * spread

    positions[i * 3] = Math.cos(angle) * r + jitter()
    positions[i * 3 + 1] = jitter() * 0.28
    positions[i * 3 + 2] = Math.sin(angle) * r + jitter()

    if (r < 0.35) color.copy(INNER).lerp(MID, r / 0.35)
    else color.copy(MID).lerp(OUTER, (r - 0.35) / 0.65)
    colors[i * 3] = color.r
    colors[i * 3 + 1] = color.g
    colors[i * 3 + 2] = color.b

    sizes[i] = (r < 0.12 ? 1.8 : 0.7) + rand() * 1.4
    phases[i] = rand()
  }

  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setAttribute('aColor', new Float32BufferAttribute(colors, 3))
  geometry.setAttribute('aSize', new Float32BufferAttribute(sizes, 1))
  geometry.setAttribute('aPhase', new Float32BufferAttribute(phases, 1))
  return geometry
}

/**
 * A distant spiral galaxy — the backdrop for the whole journey. It sits far
 * ahead and above-left, so it slowly grows as the camera travels.
 */
export default function Galaxy({ count, reduced }) {
  const geometry = useMemo(() => buildGalaxy(count, 11), [count])
  const material = useMemo(() => createGlowPointsMaterial({ scale: 300, twinkle: 0.12 }), [])
  const glow = useMemo(() => getGlowTexture(), [])
  const spin = useRef(null)
  const pointsRef = useRef(null)

  useEffect(() => () => geometry.dispose(), [geometry])
  useEffect(() => () => material.dispose(), [material])

  useFrame((state, delta) => {
    const points = pointsRef.current
    if (!points || !spin.current) return
    const dt = Math.min(delta, 0.05)
    const uniforms = points.material.uniforms
    uniforms.uPixelRatio.value = state.viewport.dpr
    if (reduced) return
    uniforms.uTime.value += dt
    spin.current.rotation.y += dt * 0.012
  })

  return (
    <group position={[-95, 48, -470]} rotation={[1.05, 0.2, -0.35]}>
      <group ref={spin}>
        <points ref={pointsRef} geometry={geometry} material={material} scale={150} frustumCulled={false} />
      </group>
      <sprite scale={[78, 78, 1]}>
        <spriteMaterial map={glow} color="#ffd9f2" transparent opacity={0.6} blending={AdditiveBlending} depthWrite={false} />
      </sprite>
      <sprite scale={[230, 230, 1]}>
        <spriteMaterial map={glow} color="#7c3aed" transparent opacity={0.22} blending={AdditiveBlending} depthWrite={false} />
      </sprite>
    </group>
  )
}
