import { useEffect, useState } from 'react'
import { Canvas, useThree } from '@react-three/fiber'
import { PerformanceMonitor } from '@react-three/drei'
import { ACESFilmicToneMapping, PCFShadowMap, setConsoleFunction } from 'three'
import { subscribeActive } from '../../lib/journey'
import { loading } from '../../lib/loading'
import { TIERS } from '../../lib/quality'
import AcademyMoon from './AcademyMoon'
import Astronaut from './astronaut/Astronaut'
import AsteroidBelt from './AsteroidBelt'
import BlackHole from './BlackHole'
import CameraRig from './CameraRig'
import Effects from './Effects'
import Galaxy from './Galaxy'
import HeroPlanet from './HeroPlanet'
import Horizon from './Horizon'
import Nebula from './Nebula'
import SpaceEnvironment from './SpaceEnvironment'
import Starfield from './Starfield'
import { STOPS } from './stations'
import { disposeSharedTextures } from './textures'

/* @react-three/fiber (up to 9.8) still creates a THREE.Clock, which three
   r183+ reports as deprecated once per canvas. Route three's own logging
   through its official hook and drop only that one notice. */
setConsoleFunction((type, message, ...params) => {
  if (type === 'warn' && typeof message === 'string' && message.includes('Clock: This module has been deprecated')) {
    return
  }
  const [first] = params
  if (first && first.isStackTrace) console[type](first.getError(message))
  else console[type](message, ...params)
})

/* Compile every shader up front (while the loader is still showing) so
   nothing hitches mid-scroll, then tell the loader the scene is ready.
   Stops far from the camera are hidden (see Station), and three only compiles
   visible objects — so reveal everything for the (synchronous) compile pass,
   otherwise each section stalls on its first appearance (seconds on
   integrated GPUs). */
function SceneReady() {
  const gl = useThree((state) => state.gl)
  const scene = useThree((state) => state.scene)
  const camera = useThree((state) => state.camera)

  useEffect(() => {
    let cancelled = false
    const finish = () => {
      if (!cancelled) requestAnimationFrame(() => loading.done('scene'))
    }
    loading.set('scene', 0.6)
    const hidden = []
    scene.traverse((obj) => {
      if (!obj.visible) {
        hidden.push(obj)
        obj.visible = true
      }
    })
    let pending = null
    try {
      if (gl.compileAsync) pending = gl.compileAsync(scene, camera)
      else gl.compile(scene, camera)
    } finally {
      hidden.forEach((obj) => {
        obj.visible = false
      })
    }
    if (pending) pending.then(finish, finish)
    else finish()
    return () => {
      cancelled = true
    }
  }, [gl, scene, camera])

  return null
}

/* Reduced motion renders on demand: a frame per section change, plus a low,
   steady frame rate so the astronaut can keep its slow idle (nothing else in
   the scene moves in this mode). */
function DemandInvalidator() {
  const invalidate = useThree((state) => state.invalidate)
  useEffect(() => {
    const unsubscribe = subscribeActive(() => invalidate())
    const idle = window.setInterval(() => invalidate(), 1000 / 24)
    return () => {
      unsubscribe()
      window.clearInterval(idle)
    }
  }, [invalidate])
  return null
}

/**
 * The single fixed WebGL canvas behind the whole page. Every stop of the
 * journey lives in this one scene; the camera rig flies between them.
 */
export default function SpaceCanvas({ tier = 'high', reduced = false }) {
  const config = TIERS[tier] ?? TIERS.high
  const maxDpr = Math.min(window.devicePixelRatio || 1, config.dpr)

  /* Adaptive quality, driven by measured frame rate (PerformanceMonitor):
     0 = everything on · 1 = bloom off · 2 = shadows off · 3+ = lower pixel
     ratio in 0.25 steps. Effects never come back once dropped (no flicker);
     only resolution recovers when frames are fast again. */
  const [level, setLevel] = useState(0)
  const bloom = config.bloom && level < 1
  const shadows = config.shadows && level < 2
  const dpr = Math.max(1, maxDpr - Math.max(0, level - 2) * 0.25)

  useEffect(() => {
    loading.set('scene', 0.3)
    return () => disposeSharedTextures()
  }, [])

  return (
    <Canvas
      dpr={dpr}
      frameloop={reduced ? 'demand' : 'always'}
      camera={{ fov: 50, near: 0.1, far: 1500, position: STOPS[0].a }}
      // Soft-edged PCF (three r185 deprecates PCFSoftShadowMap). Desktop only.
      shadows={config.shadows ? { enabled: true, type: PCFShadowMap } : false}
      gl={{
        antialias: config.antialias,
        alpha: false,
        stencil: false,
        powerPreference: 'high-performance',
        toneMapping: ACESFilmicToneMapping,
        toneMappingExposure: 1.1,
      }}
      style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
    >
      <color attach="background" args={['#04050c']} />
      <PerformanceMonitor
        flipflops={4}
        onDecline={() => setLevel((value) => Math.min(value + 1, 6))}
        onIncline={() => setLevel((value) => (value > 2 ? value - 1 : value))}
        onFallback={() => setLevel(6)}
      />

      {/* Space is dark: almost no ambient. The astronaut carries its own sun,
          fill and rim lights; the environment is for reflections only.
          High tier only: generating it compiles three's 256-sample GGX
          convolution shader, which takes tens of seconds on integrated GPUs
          under Windows (Direct3D unrolls the loop). */}
      <ambientLight intensity={0.06} />
      {tier === 'high' && <SpaceEnvironment resolution={config.envResolution} />}

      <CameraRig reduced={reduced} />

      <Starfield count={config.stars} farCount={config.farStars} reduced={reduced} />
      <Galaxy count={config.galaxy} reduced={reduced} />
      <Nebula count={config.clouds} reduced={reduced} />

      <HeroPlanet segments={config.segments} textureSize={config.planetTexture} reduced={reduced} />
      <BlackHole steps={tier === 'high' ? 110 : 60} reduced={reduced} />
      <AsteroidBelt count={config.asteroids} reduced={reduced} />
      <AcademyMoon segments={config.segments} textureSize={Math.min(384, config.planetTexture)} reduced={reduced} />
      <Horizon segments={config.segments * 2} textureSize={Math.min(384, config.planetTexture)} reduced={reduced} />

      <Astronaut url={config.astronaut} shadows={shadows} physical={config.physicalSuit} reduced={reduced} />

      {bloom && <Effects />}
      <SceneReady />
      {reduced && <DemandInvalidator />}
    </Canvas>
  )
}
