import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { AdditiveBlending, MathUtils } from 'three'
import { scrollStore } from '../../lib/scrollStore'
import Planet from './Planet'
import Station from './Station'
import { HORIZON_PLANET, isNear } from './stations'
import { getGlowTexture } from './textures'

const SURFACE = { seed: 31, colors: ['#05081c', '#121a46', '#2c3c94', '#22d3ee'], bands: 9, turbulence: 0.5, storms: 0.25 }
// The sun sits just behind the planet, so the camera sees the night side with
// a glowing, sunlit limb — a sunrise over the horizon.
const LIGHT = [0, 0.13, -1]
const HAZE = { color: '#f472b6', intensity: 0.32, scale: 1.08 }

// Placed so the horizon sits in the lower quarter of the screen at the
// contact stop, leaving the call to action over dark space.
const PLANET_CENTER = HORIZON_PLANET.center
const SUN_Z = -420
const SUN_START_Y = -64 // hidden below the rim
const SUN_END_Y = -41 // just risen above it

/**
 * Stop 6 — Contact. A calm finale: the camera settles above a huge planet
 * while the sun slowly rises over its rim as you reach the end of the page.
 */
export default function Horizon({ segments, textureSize, reduced }) {
  const glow = useMemo(() => getGlowTexture(), [])
  const sun = useRef(null)
  const corona = useRef(null)
  const streak = useRef(null)
  const planet = useRef(null)

  useFrame(() => {
    if (!isNear(6, 1.7) || !sun.current) return
    // The bright atmosphere rim fades in only as Contact arrives, so it never
    // glares behind the Education cards while those are still on screen.
    const glowIn = MathUtils.smoothstep(scrollStore.stationFloat, 5.62, 6.05)
    planet.current?.traverse((obj) => {
      const u = obj.material?.uniforms
      if (!u?.uLimb || !u.uIntensity) return
      if (obj.material.userData.baseIntensity === undefined) obj.material.userData.baseIntensity = u.uIntensity.value
      u.uIntensity.value = obj.material.userData.baseIntensity * glowIn
    })
    const p = MathUtils.clamp((scrollStore.stationFloat - 5.55) / 0.95, 0, 1)
    const eased = 1 - Math.pow(1 - p, 3)
    const y = MathUtils.lerp(SUN_START_Y, SUN_END_Y, eased)
    sun.current.position.y = y
    corona.current.position.y = y
    streak.current.position.y = y
    streak.current.material.opacity = 0.08 + eased * 0.22
  })

  return (
    <Station index={6} ahead={0.5}>
      <sprite ref={corona} position={[0, SUN_START_Y, SUN_Z - 10]} scale={[260, 260, 1]}>
        <spriteMaterial map={glow} color="#8b5cf6" transparent opacity={0.4} blending={AdditiveBlending} depthWrite={false} />
      </sprite>
      <sprite ref={sun} position={[0, SUN_START_Y, SUN_Z]} scale={[70, 70, 1]}>
        <spriteMaterial map={glow} color="#ffe4f1" transparent opacity={0.95} blending={AdditiveBlending} depthWrite={false} />
      </sprite>
      <sprite ref={streak} position={[0, SUN_START_Y, SUN_Z + 5]} scale={[520, 22, 1]}>
        <spriteMaterial map={glow} color="#f9a8d4" transparent opacity={0.1} blending={AdditiveBlending} depthWrite={false} />
      </sprite>

      <Planet
        ref={planet}
        position={PLANET_CENTER}
        // Point the sphere's pole at the camera so the visible rim follows a
        // latitude ring (smooth silhouette even at this size).
        rotation={[0.22, 0, 0]}
        radius={HORIZON_PLANET.radius}
        segments={segments}
        surface={SURFACE}
        textureSize={textureSize}
        lightDir={LIGHT}
        atmosphere="#7dd3fc"
        atmosphereScale={1.035}
        atmosphereIntensity={1.5}
        rimStrength={0.3}
        haze={HAZE}
        spin={0.004}
        flow={0.001}
        station={6}
        reduced={reduced}
      />
    </Station>
  )
}
