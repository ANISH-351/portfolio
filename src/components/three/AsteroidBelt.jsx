import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { BufferGeometry, Color, Float32BufferAttribute, IcosahedronGeometry, MeshStandardMaterial, Object3D } from 'three'
import { createGlowPointsMaterial } from './materials'
import { rng } from './noise'
import Planet from './Planet'
import Station from './Station'
import { anchoredPosition, isNear } from './stations'
import useWide from './useWide'

const ROCK_COLORS = ['#a3abcf', '#7f87ad', '#b3a6d6', '#8e9ac4', '#c4b8e0'].map((c) => new Color(c))
const DUST_COLORS = ['#c4b5fd', '#a5f3fc', '#f0abfc'].map((c) => new Color(c))
const CORE_SURFACE = { seed: 23, colors: ['#1a1035', '#6b2f72', '#f0abfc', '#22d3ee'], bands: 5, turbulence: 0.9, storms: 0.3 }
const LIGHT = [0.6, 0.5, 0.6]
const BELT_RADIUS = 5.6
const BELT_SPREAD = 1.2

function buildDust(count, seed) {
  const rand = rng(seed)
  const gauss = () => (rand() + rand() + rand() - 1.5) / 1.5
  const positions = new Float32Array(count * 3)
  const colors = new Float32Array(count * 3)
  const sizes = new Float32Array(count)
  const phases = new Float32Array(count)
  for (let i = 0; i < count; i += 1) {
    const angle = rand() * Math.PI * 2
    const r = BELT_RADIUS + gauss() * BELT_SPREAD * 1.3
    positions.set([Math.cos(angle) * r, gauss() * 0.25, Math.sin(angle) * r], i * 3)
    const c = DUST_COLORS[i % DUST_COLORS.length]
    colors.set([c.r, c.g, c.b], i * 3)
    sizes[i] = 0.4 + rand() * 0.9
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
 * Stop 3 — Experience. An asteroid belt (one instanced draw call for the
 * rocks, one for the glowing dust lane) around a small rose-violet world.
 * The camera drifts past it while you read.
 */
export default function AsteroidBelt({ count, reduced }) {
  const wide = useWide()
  const geometry = useMemo(() => new IcosahedronGeometry(1, 0), [])
  const material = useMemo(
    () =>
      new MeshStandardMaterial({
        color: '#ffffff',
        emissive: '#2e1065',
        emissiveIntensity: 0.55,
        roughness: 0.85,
        metalness: 0.1,
        flatShading: true,
      }),
    [],
  )
  const dust = useMemo(() => buildDust(count * 3, 29), [count])
  const dustMaterial = useMemo(() => createGlowPointsMaterial({ scale: 42, twinkle: 0.5 }), [])

  useEffect(
    () => () => {
      geometry.dispose()
      material.dispose()
      dustMaterial.dispose()
    },
    [geometry, material, dustMaterial],
  )
  useEffect(() => () => dust.dispose(), [dust])

  const rocksRef = useRef(null)
  const beltRef = useRef(null)
  const dustRef = useRef(null)

  useLayoutEffect(() => {
    const mesh = rocksRef.current
    if (!mesh) return
    const rand = rng(17)
    const dummy = new Object3D()
    const gauss = () => (rand() + rand() + rand() - 1.5) / 1.5
    for (let i = 0; i < count; i += 1) {
      const angle = rand() * Math.PI * 2
      const r = BELT_RADIUS + gauss() * BELT_SPREAD
      dummy.position.set(Math.cos(angle) * r, gauss() * 0.35, Math.sin(angle) * r)
      const s = 0.04 + Math.pow(rand(), 3) * 0.26
      dummy.scale.set(s * (0.7 + rand() * 0.6), s * (0.6 + rand() * 0.5), s * (0.7 + rand() * 0.6))
      dummy.rotation.set(rand() * 6.28, rand() * 6.28, rand() * 6.28)
      dummy.updateMatrix()
      mesh.setMatrixAt(i, dummy.matrix)
      mesh.setColorAt(i, ROCK_COLORS[i % ROCK_COLORS.length])
    }
    mesh.instanceMatrix.needsUpdate = true
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
    mesh.computeBoundingSphere()
  }, [count])

  useFrame((state, delta) => {
    if (!isNear(3) || !beltRef.current || !dustRef.current) return
    const dt = Math.min(delta, 0.05)
    const uniforms = dustRef.current.material.uniforms
    uniforms.uPixelRatio.value = state.viewport.dpr
    if (reduced) return
    uniforms.uTime.value += dt
    beltRef.current.rotation.y += dt * 0.035
  })

  return (
    <Station index={3} ahead={0.55}>
      <group position={anchoredPosition(3, 'belt', wide)} rotation={[0.42, 0, -0.18]}>
        <group ref={beltRef}>
          <instancedMesh key={count} ref={rocksRef} args={[geometry, material, count]} />
          <points ref={dustRef} geometry={dust} material={dustMaterial} frustumCulled={false} />
        </group>
        <Planet
          radius={1.4}
          segments={48}
          surface={CORE_SURFACE}
          textureSize={256}
          lightDir={LIGHT}
          atmosphere="#f0abfc"
          atmosphereIntensity={1.1}
          spin={0.06}
          station={3}
          reduced={reduced}
        />
      </group>
    </Station>
  )
}
