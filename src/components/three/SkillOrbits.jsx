import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import {
  AdditiveBlending,
  BufferGeometry,
  Color,
  Float32BufferAttribute,
  MathUtils,
  MeshBasicMaterial,
  Object3D,
  SphereGeometry,
} from 'three'
import { ACCENT_COLORS, SKILL_GROUPS } from '../../data/content'
import { scrollStore } from '../../lib/scrollStore'
import { createCoreMaterial, createGlowPointsMaterial } from './materials'
import Station from './Station'
import { anchoredPosition, isNear } from './stations'
import { getGlowTexture } from './textures'
import useWide from './useWide'

const FIRST_RING = 1.55
const RING_GAP = 0.48

/* One moon per skill, on its group's ring. */
const MOONS = SKILL_GROUPS.flatMap((group, g) =>
  group.skills.map((_, j) => {
    const radius = FIRST_RING + g * RING_GAP
    return {
      group: g,
      radius,
      phase: (j / group.skills.length) * Math.PI * 2 + g * 0.9,
      speed: (0.55 / Math.sqrt(radius)) * (g % 2 ? -1 : 1),
    }
  }),
)

/**
 * Stop 2 — Skills. A glowing core with one orbit per skill group and one
 * moon per skill (7 rings, 27 moons, instanced). The group highlighted in the
 * DOM (scrollStore.skillActive) lights up its ring and swells its moons.
 */
export default function SkillOrbits({ reduced }) {
  const wide = useWide()
  const glow = useMemo(() => getGlowTexture(), [])
  const groupColors = useMemo(() => SKILL_GROUPS.map((g) => new Color(ACCENT_COLORS[g.accent])), [])

  const ringMaterials = useMemo(
    () =>
      groupColors.map(
        (color) =>
          new MeshBasicMaterial({ color, transparent: true, opacity: 0.16, blending: AdditiveBlending, depthWrite: false }),
      ),
    [groupColors],
  )
  const moonGeometry = useMemo(() => new SphereGeometry(1, 16, 12), [])
  const moonMaterial = useMemo(() => new MeshBasicMaterial(), [])
  const coreMaterial = useMemo(() => createCoreMaterial(), [])

  const glowGeometry = useMemo(() => {
    const geometry = new BufferGeometry()
    const colors = new Float32Array(MOONS.length * 3)
    MOONS.forEach((m, i) => {
      const c = groupColors[m.group]
      colors.set([c.r, c.g, c.b], i * 3)
    })
    geometry.setAttribute('position', new Float32BufferAttribute(new Float32Array(MOONS.length * 3), 3))
    geometry.setAttribute('aColor', new Float32BufferAttribute(colors, 3))
    geometry.setAttribute('aSize', new Float32BufferAttribute(new Float32Array(MOONS.length).fill(1.2), 1))
    geometry.setAttribute('aPhase', new Float32BufferAttribute(new Float32Array(MOONS.length), 1))
    return geometry
  }, [groupColors])
  const glowMaterial = useMemo(() => createGlowPointsMaterial({ scale: 46, twinkle: 0 }), [])

  useEffect(
    () => () => {
      ringMaterials.forEach((m) => m.dispose())
      moonGeometry.dispose()
      moonMaterial.dispose()
      coreMaterial.dispose()
      glowGeometry.dispose()
      glowMaterial.dispose()
    },
    [ringMaterials, moonGeometry, moonMaterial, coreMaterial, glowGeometry, glowMaterial],
  )

  const moonsRef = useRef(null)
  const coreRef = useRef(null)
  const glowRef = useRef(null)
  const ringRefs = useRef([])
  const sim = useRef({ t: 0, emphasis: SKILL_GROUPS.map(() => 0), dummy: new Object3D() })

  useLayoutEffect(() => {
    const mesh = moonsRef.current
    if (!mesh) return
    MOONS.forEach((m, i) => mesh.setColorAt(i, groupColors[m.group]))
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
  }, [groupColors])

  useFrame((state, delta) => {
    const mesh = moonsRef.current
    const glowPoints = glowRef.current
    if (!mesh || !glowPoints || !isNear(2, 1.8)) return
    const dt = Math.min(delta, 0.05)
    const s = sim.current
    const dummy = s.dummy
    if (!reduced) s.t += dt

    const active = scrollStore.skillActive
    s.emphasis.forEach((value, g) => {
      s.emphasis[g] = MathUtils.damp(value, active === g ? 1 : 0, 6, dt)
      const ring = ringRefs.current[g]
      if (ring) ring.material.opacity = 0.14 + s.emphasis[g] * 0.72
    })

    const positions = glowPoints.geometry.attributes.position
    const sizes = glowPoints.geometry.attributes.aSize
    MOONS.forEach((m, i) => {
      const angle = m.phase + s.t * m.speed
      const x = Math.cos(angle) * m.radius
      const y = Math.sin(angle) * m.radius
      const e = s.emphasis[m.group]
      dummy.position.set(x, y, 0)
      dummy.scale.setScalar(0.07 + e * 0.07)
      dummy.updateMatrix()
      mesh.setMatrixAt(i, dummy.matrix)
      positions.setXYZ(i, x, y, 0)
      sizes.setX(i, 1.1 + e * 2.4)
    })
    mesh.instanceMatrix.needsUpdate = true
    positions.needsUpdate = true
    sizes.needsUpdate = true

    glowPoints.material.uniforms.uPixelRatio.value = state.viewport.dpr
    if (coreRef.current) coreRef.current.scale.setScalar(1 + Math.sin(s.t * 1.6) * 0.035)
  })

  return (
    <Station index={2} range={1.8}>
      <group position={anchoredPosition(2, 'orbits', wide)} scale={wide ? 1 : 0.8}>
        <group rotation={[-1.12, 0.1, 0.22]}>
          <mesh ref={coreRef} material={coreMaterial}>
            <sphereGeometry args={[0.72, 48, 24]} />
          </mesh>
          <sprite scale={[5.5, 5.5, 1]}>
            <spriteMaterial map={glow} color="#22d3ee" transparent opacity={0.55} blending={AdditiveBlending} depthWrite={false} />
          </sprite>
          <sprite scale={[11, 11, 1]}>
            <spriteMaterial map={glow} color="#7c3aed" transparent opacity={0.3} blending={AdditiveBlending} depthWrite={false} />
          </sprite>

          {SKILL_GROUPS.map((group, g) => (
            <mesh
              key={group.name}
              ref={(el) => {
                ringRefs.current[g] = el
              }}
              material={ringMaterials[g]}
            >
              <torusGeometry args={[FIRST_RING + g * RING_GAP, 0.012, 6, 200]} />
            </mesh>
          ))}

          <instancedMesh ref={moonsRef} args={[moonGeometry, moonMaterial, MOONS.length]} frustumCulled={false} />
          <points ref={glowRef} geometry={glowGeometry} material={glowMaterial} frustumCulled={false} />
        </group>
      </group>
    </Station>
  )
}
