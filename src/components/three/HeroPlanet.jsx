import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import Planet from './Planet'
import Station from './Station'
import { anchoredPosition, isNear } from './stations'
import useWide from './useWide'

const SURFACE = { seed: 7, colors: ['#0b1033', '#3b2a8f', '#38bdf8', '#f472b6'], bands: 6, turbulence: 0.7, storms: 0.4 }
const LIGHT = [-0.75, 0.45, 0.55]
const RING = {
  inner: 5.6,
  outer: 9.4,
  colorA: '#67e8f9',
  colorB: '#c4b5fd',
  opacity: 0.62,
  rotation: [Math.PI / 2 - 0.48, 0.16, 0],
}

/** Stop 0 — the hero planet: ringed gas giant with a small moon in orbit. */
export default function HeroPlanet({ segments, textureSize, reduced }) {
  const wide = useWide()
  const moonOrbit = useRef(null)

  useFrame((_, delta) => {
    if (reduced || !isNear(0) || !moonOrbit.current) return
    moonOrbit.current.rotation.y += Math.min(delta, 0.05) * 0.12
  })

  return (
    <Station index={0}>
      <Planet
        position={anchoredPosition(0, 'heroPlanet', wide)}
        rotation={[0.18, 0, -0.32]}
        radius={4.2}
        segments={segments}
        surface={SURFACE}
        textureSize={textureSize}
        lightDir={LIGHT}
        atmosphere="#67e8f9"
        atmosphereIntensity={0.95}
        rimStrength={0.8}
        ring={RING}
        spin={0.035}
        station={0}
        reduced={reduced}
      >
        <group ref={moonOrbit} rotation={[0.25, 0.8, 0.12]}>
          <mesh position={[12.5, 0, 0]}>
            <sphereGeometry args={[0.55, 32, 16]} />
            <meshStandardMaterial color="#cbd5f5" roughness={0.85} metalness={0.05} />
          </mesh>
        </group>
      </Planet>
    </Station>
  )
}
