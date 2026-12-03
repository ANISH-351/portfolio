import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { BufferGeometry, Color, Float32BufferAttribute } from 'three'
import { scrollStore } from '../../lib/scrollStore'
import { createGlowPointsMaterial } from './materials'
import { rng } from './noise'

const PALETTE = [
  { color: '#e8efff', weight: 0.62 },
  { color: '#a5f3fc', weight: 0.14 },
  { color: '#c4b5fd', weight: 0.13 },
  { color: '#fbcfe8', weight: 0.07 },
  { color: '#fde68a', weight: 0.04 },
].map((entry) => ({ ...entry, value: new Color(entry.color) }))

function pickColor(r) {
  let acc = 0
  for (const entry of PALETTE) {
    acc += entry.weight
    if (r <= acc) return entry.value
  }
  return PALETTE[0].value
}

function buildGeometry(count, seed, place) {
  const rand = rng(seed)
  const positions = new Float32Array(count * 3)
  const colors = new Float32Array(count * 3)
  const sizes = new Float32Array(count)
  const phases = new Float32Array(count)
  const p = [0, 0, 0]

  for (let i = 0; i < count; i += 1) {
    place(rand, p)
    positions.set(p, i * 3)
    const c = pickColor(rand())
    colors.set([c.r, c.g, c.b], i * 3)
    sizes[i] = rand() < 0.025 ? 2.2 + rand() * 1.8 : 0.45 + rand() * rand() * 1.7
    phases[i] = rand()
  }

  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setAttribute('aColor', new Float32BufferAttribute(colors, 3))
  geometry.setAttribute('aSize', new Float32BufferAttribute(sizes, 1))
  geometry.setAttribute('aPhase', new Float32BufferAttribute(phases, 1))
  geometry.computeBoundingSphere()
  return geometry
}

/* Volume that surrounds the whole flight path → real depth parallax. */
const placeNear = (rand, p) => {
  p[0] = (rand() - 0.5) * 210
  p[1] = (rand() - 0.5) * 140
  p[2] = 60 - rand() * 520
}

/* Distant shell — slowly rotates, reads as the deep "sky". */
const placeFar = (rand, p) => {
  const u = rand() * 2 - 1
  const theta = rand() * Math.PI * 2
  const r = 430 + rand() * 160
  const s = Math.sqrt(1 - u * u)
  p[0] = Math.cos(theta) * s * r
  p[1] = u * r
  p[2] = Math.sin(theta) * s * r
}

/**
 * Two-layer starfield, two draw calls total. Stars twinkle, swell slightly
 * with scroll speed ("warp"), and the far shell rotates very slowly.
 */
export default function Starfield({ count, farCount, reduced }) {
  const near = useMemo(() => buildGeometry(count, 1, placeNear), [count])
  const far = useMemo(() => buildGeometry(farCount, 2, placeFar), [farCount])
  const nearMaterial = useMemo(() => createGlowPointsMaterial({ scale: 70, twinkle: 0.35 }), [])
  const farMaterial = useMemo(() => createGlowPointsMaterial({ scale: 560, twinkle: 0.5 }), [])
  const nearRef = useRef(null)
  const farRef = useRef(null)

  useEffect(() => () => near.dispose(), [near])
  useEffect(() => () => far.dispose(), [far])
  useEffect(
    () => () => {
      nearMaterial.dispose()
      farMaterial.dispose()
    },
    [nearMaterial, farMaterial],
  )

  useFrame((state, delta) => {
    const nearPoints = nearRef.current
    const farPoints = farRef.current
    if (!nearPoints || !farPoints) return
    const dt = Math.min(delta, 0.05)
    const dpr = state.viewport.dpr
    const warp = scrollStore.warp
    const nearU = nearPoints.material.uniforms
    const farU = farPoints.material.uniforms
    nearU.uPixelRatio.value = dpr
    farU.uPixelRatio.value = dpr
    nearU.uWarp.value = warp * 0.9
    farU.uWarp.value = warp * 0.3
    if (reduced) return
    nearU.uTime.value += dt
    farU.uTime.value += dt
    farPoints.rotation.y += dt * 0.0045
    farPoints.rotation.z += dt * 0.0015
  })

  return (
    <>
      <points ref={nearRef} geometry={near} material={nearMaterial} frustumCulled={false} />
      <points ref={farRef} geometry={far} material={farMaterial} position={[0, 0, -180]} frustumCulled={false} />
    </>
  )
}
