import { Component, Suspense, useCallback, useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Euler, MathUtils, Object3D, Quaternion, Vector3 } from 'three'
import { getActive } from '../../../lib/journey'
import { loading } from '../../../lib/loading'
import { scrollStore } from '../../../lib/scrollStore'
import useWide from '../useWide'
import AstronautModel from './AstronautModel'
import { createChoreography } from './choreography'

const TAU = Math.PI * 2
const SUN_OFFSET = new Vector3(-6, 7, 5.5) // fixed in world space: one strong sun
const wave = (t, period, phase = 0) => Math.sin((t / period) * TAU + phase)

class ModelBoundary extends Component {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  componentDidCatch(error) {
    console.warn('Astronaut model unavailable:', error?.message ?? error)
    loading.done('model')
  }

  render() {
    return this.state.failed ? null : this.props.children
  }
}

/**
 * The astronaut companion. It travels with the camera through every section:
 * a GSAP timeline (scrubbed by the ScrollTrigger-driven journey) moves it
 * between screen lanes beside the content, layered sine waves add a slow
 * drift and inertial tumble, its head follows the cursor, and near the
 * contact section it reaches out and waves. Its own sun / fill / rim lights
 * follow it so it is always lit like a figure in open space.
 *
 * Reduced motion: no drift, tumble, scroll travel or cursor tracking — it
 * sits in the current section's lane with a slow, small idle.
 */
export default function Astronaut({ url, shadows, physical, reduced }) {
  const wide = useWide()
  const choreo = useMemo(() => createChoreography(wide), [wide])
  useEffect(() => () => choreo.tl.kill(), [choreo])

  const lightTarget = useMemo(() => new Object3D(), [])
  const holder = useRef(null)
  const sun = useRef(null)
  const rim = useRef(null)
  const fill = useRef(null)
  const rig = useRef({ controller: null, flipped: false })
  const sim = useRef({
    t: 0,
    init: false,
    local: new Vector3(),
    world: new Vector3(),
    euler: new Euler(),
    quat: new Quaternion(),
    inv: new Quaternion(),
    dir: new Vector3(),
    tmp: new Vector3(),
    look: { yaw: 0, pitch: 0 },
  })

  useEffect(() => {
    loading.set('model', 0.15)
  }, [])

  const onReady = useCallback((controller, flipped) => {
    rig.current = { controller, flipped }
  }, [])

  useFrame(({ camera }, delta) => {
    const g = holder.current
    if (!g) return
    const dt = Math.min(delta, 1 / 20)
    const s = sim.current
    s.t += dt * (reduced ? 0.55 : 1)
    const t = s.t

    // ---- choreography: lane for the current point of the journey --------
    const stop = reduced ? getActive() : scrollStore.stationFloat
    choreo.tl.time(MathUtils.clamp(stop, 0, choreo.tl.duration()))
    const p = choreo.pose

    const tanHalf = Math.tan(MathUtils.degToRad(camera.fov / 2))
    const halfH = tanHalf * p.depth
    const halfW = halfH * camera.aspect
    const drift = reduced ? 0 : 1
    const tx = p.nx * halfW * 0.92 + drift * (0.3 * wave(t, 9.1) + 0.12 * wave(t, 6.3, 1))
    const ty = p.ny * halfH + drift * (0.26 * wave(t, 11.7, 2) + 0.1 * wave(t, 7.1, 0.4))
    const tz = -p.depth + drift * (0.4 * wave(t, 8.3, 0.5) + 0.15 * wave(t, 12.9, 2.2))

    // Damped in camera space (so it never lags behind a moving camera).
    if (!s.init || reduced) {
      s.local.set(tx, ty, tz)
      s.init = true
    } else {
      s.local.x = MathUtils.damp(s.local.x, tx, 2.2, dt)
      s.local.y = MathUtils.damp(s.local.y, ty, 2.2, dt)
      s.local.z = MathUtils.damp(s.local.z, tz, 2.2, dt)
    }
    s.world.copy(s.local).applyQuaternion(camera.quaternion).add(camera.position)
    g.position.copy(s.world)

    // ---- orientation: face the viewer, lane yaw + slow inertial tumble ---
    const tumble = reduced ? 0 : 1
    s.euler.set(
      tumble * (0.1 * wave(t, 13.1) + 0.05 * wave(t, 7.7, 1)),
      p.ry + tumble * (0.22 * wave(t, 17.3, 0.7) + 0.06 * wave(t, 9.9, 2.4)),
      tumble * (0.09 * wave(t, 11.3, 2) + 0.04 * wave(t, 6.9, 0.3)),
    )
    s.quat.setFromEuler(s.euler)
    g.quaternion.copy(camera.quaternion).multiply(s.quat)

    // ---- head follows the cursor (clamped + damped) ----------------------
    const controller = rig.current.controller
    if (controller) {
      let lookYaw = 0
      let lookPitch = 0
      if (!reduced) {
        // A point "on the glass" between viewer and astronaut, under the cursor.
        const d = p.depth * 0.35
        s.dir
          .set(scrollStore.pointerX * tanHalf * camera.aspect * d, scrollStore.pointerY * tanHalf * d, -d)
          .sub(s.local)
          .applyQuaternion(s.inv.copy(s.quat).invert())
        if (rig.current.flipped) s.dir.set(-s.dir.x, s.dir.y, -s.dir.z)
        const { LEFT, FWD, UP } = controller.frame
        const x = s.dir.dot(LEFT)
        const z = s.dir.dot(FWD)
        const y = s.dir.dot(UP)
        lookYaw = MathUtils.clamp(Math.atan2(x, Math.max(z, 0.05)), -0.75, 0.75)
        lookPitch = MathUtils.clamp(-Math.atan2(y, Math.hypot(x, z)), -0.45, 0.5)
      }
      s.look.yaw = MathUtils.damp(s.look.yaw, lookYaw, 2, dt)
      s.look.pitch = MathUtils.damp(s.look.pitch, lookPitch, 2, dt)

      const reach = reduced ? 0 : MathUtils.smoothstep(stop, 5.55, 6.05)
      controller.update(t, dt, { amp: reduced ? 0.4 : 1, look: s.look, wave: reach })
    }

    // ---- lights travel with it ------------------------------------------
    lightTarget.position.copy(s.world)
    lightTarget.updateMatrixWorld()
    if (sun.current) sun.current.position.copy(s.world).add(SUN_OFFSET)
    if (rim.current) {
      // Behind the astronaut (as seen from the camera), slightly above.
      s.tmp.set(-1.6, 2.6, -7).applyQuaternion(camera.quaternion)
      rim.current.position.copy(s.world).add(s.tmp)
    }
    if (fill.current) {
      s.tmp.set(4.5, -2.5, 4).applyQuaternion(camera.quaternion)
      fill.current.position.copy(s.world).add(s.tmp)
    }
  })

  return (
    <>
      <primitive object={lightTarget} />
      {/* Hard sun: the key light, with soft-edged shadows on desktop. */}
      <directionalLight
        ref={sun}
        target={lightTarget}
        color="#fff1e0"
        intensity={3.4}
        castShadow={shadows}
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-2.6}
        shadow-camera-right={2.6}
        shadow-camera-top={2.6}
        shadow-camera-bottom={-2.6}
        shadow-camera-near={1}
        shadow-camera-far={28}
        shadow-bias={-0.0004}
        shadow-normalBias={0.035}
        shadow-radius={4}
      />
      {/* Rim from behind: makes the silhouette glow against black space. */}
      <directionalLight ref={rim} target={lightTarget} color="#9fe7ff" intensity={2.6} />
      {/* Very dim cool fill so the shadow side isn't pure black. */}
      <directionalLight ref={fill} target={lightTarget} color="#6f8cff" intensity={0.22} />

      <group ref={holder}>
        <ModelBoundary>
          <Suspense fallback={null}>
            <AstronautModel url={url} shadows={shadows} physical={physical} onReady={onReady} />
          </Suspense>
        </ModelBoundary>
      </group>
    </>
  )
}
