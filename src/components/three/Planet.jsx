import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { createAtmosphereMaterial, createPlanetMaterial, createRingMaterial } from './materials'
import { isNear } from './stations'
import { bakePlanetTexture } from './textures'

/**
 * Reusable planet: baked gas-giant surface, fresnel rim, additive atmosphere,
 * optional banded ring and optional outer haze. Pass module-level constants
 * for `surface`, `lightDir`, `ring` and `haze` so nothing is rebuilt per render.
 */
export default function Planet({
  radius = 1,
  segments = 64,
  surface,
  textureSize = 512,
  lightDir,
  atmosphere = '#67e8f9',
  atmosphereScale = 1.15,
  atmosphereIntensity = 1.3,
  rimStrength = 1,
  spin = 0.03,
  flow = 0.004,
  ring = null,
  haze = null,
  station,
  reduced = false,
  children,
  ...groupProps
}) {
  const texture = useMemo(() => bakePlanetTexture(surface, textureSize), [surface, textureSize])
  const surfaceMaterial = useMemo(
    () => createPlanetMaterial({ map: texture, lightDir, rim: atmosphere, rimStrength, flow }),
    [texture, lightDir, atmosphere, rimStrength, flow],
  )
  const atmosphereMaterial = useMemo(
    () => createAtmosphereMaterial({ color: atmosphere, intensity: atmosphereIntensity, scale: atmosphereScale, lightDir }),
    [atmosphere, atmosphereIntensity, atmosphereScale, lightDir],
  )
  const hazeMaterial = useMemo(
    () => (haze ? createAtmosphereMaterial({ ...haze, lightDir }) : null),
    [haze, lightDir],
  )
  const ringMaterial = useMemo(() => (ring ? createRingMaterial(ring) : null), [ring])

  useEffect(() => () => texture.dispose(), [texture])
  useEffect(() => () => surfaceMaterial.dispose(), [surfaceMaterial])
  useEffect(() => () => atmosphereMaterial.dispose(), [atmosphereMaterial])
  useEffect(() => () => hazeMaterial?.dispose(), [hazeMaterial])
  useEffect(() => () => ringMaterial?.dispose(), [ringMaterial])

  const body = useRef(null)

  useFrame((_, delta) => {
    if (reduced || !body.current) return
    if (station !== undefined && !isNear(station)) return
    const dt = Math.min(delta, 0.05)
    body.current.rotation.y += spin * dt
    body.current.material.uniforms.uTime.value += dt
  })

  const shellSegments = Math.max(32, Math.round(segments * 0.75))

  return (
    <group {...groupProps}>
      <mesh ref={body} material={surfaceMaterial}>
        <sphereGeometry args={[radius, segments, Math.round(segments / 2)]} />
      </mesh>
      <mesh material={atmosphereMaterial} scale={atmosphereScale}>
        <sphereGeometry args={[radius, shellSegments, Math.round(shellSegments / 2)]} />
      </mesh>
      {hazeMaterial && (
        <mesh material={hazeMaterial} scale={haze.scale}>
          <sphereGeometry args={[radius, shellSegments, Math.round(shellSegments / 2)]} />
        </mesh>
      )}
      {ringMaterial && (
        <mesh material={ringMaterial} rotation={ring.rotation}>
          <ringGeometry args={[ring.inner, ring.outer, 160, 1]} />
        </mesh>
      )}
      {children}
    </group>
  )
}
