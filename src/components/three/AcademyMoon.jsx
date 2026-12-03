import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import Planet from './Planet'
import Station from './Station'
import { anchoredPosition, isNear } from './stations'
import useWide from './useWide'

const SURFACE = { seed: 19, colors: ['#0c1636', '#4f46e5', '#c7d2fe', '#22d3ee'], bands: 4, turbulence: 1.2, storms: 0.25 }
const LIGHT = [0.7, 0.4, 0.6]
const RING = {
  inner: 3.0,
  outer: 4.3,
  colorA: '#c4b5fd',
  colorB: '#67e8f9',
  opacity: 0.42,
  rotation: [Math.PI / 2 - 0.45, 0.25, 0],
}

/** Stop 5 — Education. A small icy ringed moon with two moonlets. */
export default function AcademyMoon({ segments, textureSize, reduced }) {
  const wide = useWide()
  const moonlets = useRef(null)

  useFrame((_, delta) => {
    if (reduced || !isNear(5) || !moonlets.current) return
    moonlets.current.rotation.y += Math.min(delta, 0.05) * 0.25
  })

  return (
    <Station index={5} ahead={0.55}>
      <Planet
        position={anchoredPosition(5, 'moon', wide)}
        rotation={[0.1, 0, 0.28]}
        radius={2.3}
        segments={segments}
        surface={SURFACE}
        textureSize={textureSize}
        lightDir={LIGHT}
        atmosphere="#a5b4fc"
        atmosphereIntensity={1.2}
        ring={RING}
        spin={0.05}
        station={5}
        reduced={reduced}
      >
        <group ref={moonlets} rotation={[0.35, 0, 0.1]}>
          <mesh position={[5.4, 0.2, 0]}>
            <sphereGeometry args={[0.28, 24, 12]} />
            <meshStandardMaterial color="#e0e7ff" roughness={0.9} />
          </mesh>
          <mesh position={[-4.2, -0.3, 2.6]}>
            <sphereGeometry args={[0.18, 20, 10]} />
            <meshStandardMaterial color="#c4b5fd" roughness={0.9} />
          </mesh>
        </group>
      </Planet>
    </Station>
  )
}
