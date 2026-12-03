import { Component, Suspense, useCallback, useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Euler, MathUtils, Object3D, Quaternion, Vector3 } from 'three'
import { getActive } from '../../../lib/journey'
import { loading } from '../../../lib/loading'
import { scrollStore } from '../../../lib/scrollStore'
import { blackHoleFrame } from '../blackHoleFrame'
import { HORIZON_PLANET, anchoredPosition } from '../stations'
import useWide from '../useWide'
import AstronautModel, { ASTRONAUT_HEIGHT } from './AstronautModel'
import { createChoreography } from './choreography'

const TAU = Math.PI * 2
const SUN_OFFSET = new Vector3(-6, 7, 5.5) // fixed in world space: one strong sun
const BODY = 1.6 // collision margin: roughly half the astronaut's height
const DRAG_SPEED = 0.012 // radians per dragged pixel
const wave = (t, period, phase = 0) => Math.sin((t / period) * TAU + phase)
const wrapAngle = (a) => Math.atan2(Math.sin(a), Math.cos(a))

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

/* Planets the astronaut must never pass into (world space, per layout). */
function buildObstacles(wide) {
  const at = (stop, key) => new Vector3(...anchoredPosition(stop, key, wide))
  const hole = blackHoleFrame(wide)
  return [
    { c: at(0, 'heroPlanet'), r: 4.2 * 1.12 },
    { c: at(3, 'belt'), r: 1.4 * 1.25 },
    { c: at(5, 'moon'), r: 2.3 * 1.25 },
    { c: new Vector3(...HORIZON_PLANET.center), r: HORIZON_PLANET.radius * 1.04 },
    { c: hole.center.clone(), r: hole.shadowRadius * 1.2 },
  ]
}

/**
 * If `point` is inside a planet (plus the body margin), slide it straight out
 * to the planet's surface — sideways / up / down, keeping roughly the same
 * distance from the camera, so the astronaut goes around planets instead of
 * through them (and never balloons toward the lens). Returns true if moved.
 */
function pushOutOfPlanets(point, obstacles, tmp) {
  let moved = false
  for (let pass = 0; pass < 2; pass += 1) {
    for (const o of obstacles) {
      const R = o.r + BODY
      tmp.copy(point).sub(o.c)
      const dist = tmp.length()
      if (dist >= R) continue
      if (dist < 1e-4) tmp.set(0, 1, 0)
      else tmp.divideScalar(dist)
      point.copy(o.c).addScaledVector(tmp, R)
      moved = true
    }
  }
  return moved
}

/**
 * The astronaut companion. It travels with the camera through every section:
 * a GSAP timeline (scrubbed by the ScrollTrigger-driven journey) moves it
 * between screen lanes beside the content — kept below the fixed header and
 * never inside a planet — layered sine waves add a slow drift and inertial
 * tumble, its head follows the cursor, and near the contact section it
 * reaches out and waves. Right-click + drag on it to spin it; release and it
 * eases back. Its own sun / fill / rim lights follow it.
 *
 * Reduced motion: no drift, tumble, scroll travel or cursor tracking — it
 * sits in the current section's lane with a slow idle.
 */
export default function Astronaut({ url, shadows, physical, reduced }) {
  const wide = useWide()
  const choreo = useMemo(() => createChoreography(wide), [wide])
  useEffect(() => () => choreo.tl.kill(), [choreo])
  const obstacles = useMemo(() => buildObstacles(wide), [wide])

  const lightTarget = useMemo(() => new Object3D(), [])
  const holder = useRef(null)
  const sun = useRef(null)
  const rim = useRef(null)
  const fill = useRef(null)
  const rig = useRef({ controller: null, flipped: false })
  const headerBottom = useRef(80)
  const drag = useRef({ active: false, armed: false, x: 0, y: 0, yaw: 0, pitch: 0, hit: null })
  const sim = useRef({
    t: 0,
    init: false,
    local: new Vector3(),
    world: new Vector3(),
    target: new Vector3(),
    euler: new Euler(),
    quat: new Quaternion(),
    user: new Quaternion(),
    userEuler: new Euler(0, 0, 0, 'YXZ'),
    inv: new Quaternion(),
    dir: new Vector3(),
    tmp: new Vector3(),
    tmp2: new Vector3(),
    look: { yaw: 0, pitch: 0 },
  })

  useEffect(() => {
    loading.set('model', 0.15)
  }, [])

  // The fixed header's bottom edge, so the astronaut never floats under it.
  useEffect(() => {
    const measure = () => {
      const header = document.querySelector('header')
      if (header) headerBottom.current = header.getBoundingClientRect().bottom
    }
    measure()
    window.addEventListener('resize', measure)
    return () => window.removeEventListener('resize', measure)
  }, [])

  // Right-click + drag on the astronaut rotates it.
  useEffect(() => {
    const d = drag.current
    const isOver = (e) => {
      const h = d.hit
      if (!h) return false
      const dx = (e.clientX - h.x) / h.rx
      const dy = (e.clientY - h.y) / h.ry
      return dx * dx + dy * dy <= 1
    }
    const onDown = (e) => {
      if (e.button !== 2 || e.pointerType === 'touch' || !isOver(e)) return
      d.active = true
      d.armed = true
      d.x = e.clientX
      d.y = e.clientY
      document.documentElement.classList.add('astro-dragging')
      e.preventDefault()
    }
    const onMove = (e) => {
      if (!d.active) return
      d.yaw += (e.clientX - d.x) * DRAG_SPEED
      d.pitch += (e.clientY - d.y) * DRAG_SPEED
      d.x = e.clientX
      d.y = e.clientY
    }
    const end = () => {
      if (!d.active) return
      d.active = false
      // Return the short way round.
      d.yaw = wrapAngle(d.yaw)
      d.pitch = wrapAngle(d.pitch)
      document.documentElement.classList.remove('astro-dragging')
      window.setTimeout(() => {
        d.armed = false
      }, 400)
    }
    const onUp = (e) => {
      if (e.button === 2) end()
    }
    // Only suppress the browser menu for a right-click on the astronaut.
    const onContextMenu = (e) => {
      if (d.active || d.armed || isOver(e)) e.preventDefault()
    }
    window.addEventListener('pointerdown', onDown)
    window.addEventListener('pointermove', onMove, { passive: true })
    window.addEventListener('pointerup', onUp)
    window.addEventListener('blur', end)
    window.addEventListener('contextmenu', onContextMenu)
    return () => {
      window.removeEventListener('pointerdown', onDown)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('blur', end)
      window.removeEventListener('contextmenu', onContextMenu)
      document.documentElement.classList.remove('astro-dragging')
    }
  }, [])

  const onReady = useCallback((controller, flipped) => {
    rig.current = { controller, flipped }
  }, [])

  useFrame(({ camera, size }, delta) => {
    const g = holder.current
    if (!g) return
    const dt = Math.min(delta, 1 / 20)
    const s = sim.current
    const dr = drag.current
    s.t += dt * (reduced ? 0.55 : 1)
    const t = s.t

    // ---- choreography: lane for the current point of the journey --------
    const stop = reduced ? getActive() : scrollStore.stationFloat
    choreo.tl.time(MathUtils.clamp(stop, 0, choreo.tl.duration()))
    const p = choreo.pose

    const tanHalf = Math.tan(MathUtils.degToRad(camera.fov / 2))
    const halfH = tanHalf * p.depth
    const halfW = halfH * camera.aspect

    // Keep the whole figure (incl. raised hands + drift) below the header.
    const vh = Math.max(1, size.height)
    const topLimit = 1 - (2 * (headerBottom.current + 10)) / vh
    const reachUp = (ASTRONAUT_HEIGHT * 0.62) / halfH
    const reachDown = (ASTRONAUT_HEIGHT * 0.45) / halfH
    const ny = MathUtils.clamp(p.ny, -1 + reachDown, Math.max(-1 + reachDown, topLimit - reachUp))

    const drift = reduced ? 0 : 1
    const tx = p.nx * halfW * 0.92 + drift * (0.3 * wave(t, 9.1) + 0.12 * wave(t, 6.3, 1))
    const ty = ny * halfH + drift * (0.26 * wave(t, 11.7, 2) + 0.1 * wave(t, 7.1, 0.4))
    const tz = -p.depth + drift * (0.4 * wave(t, 8.3, 0.5) + 0.15 * wave(t, 12.9, 2.2))

    // Never inside a planet: slide the target around it (world space), then
    // back into camera space.
    s.inv.copy(camera.quaternion).invert()
    s.target.set(tx, ty, tz).applyQuaternion(camera.quaternion).add(camera.position)
    const pushed = pushOutOfPlanets(s.target, obstacles, s.tmp)
    s.target.sub(camera.position).applyQuaternion(s.inv)

    // Damped in camera space (so it never lags behind a moving camera).
    if (!s.init || reduced) {
      s.local.copy(s.target)
      s.init = true
    } else {
      const lambda = pushed ? 5 : 2.2
      s.local.x = MathUtils.damp(s.local.x, s.target.x, lambda, dt)
      s.local.y = MathUtils.damp(s.local.y, s.target.y, lambda, dt)
      s.local.z = MathUtils.damp(s.local.z, s.target.z, lambda, dt)
    }

    // Final guard: whatever the motion, the figure stays below the header.
    const camDepth = -s.local.z
    if (camDepth > 0.1) {
      const maxY = topLimit * tanHalf * camDepth - ASTRONAUT_HEIGHT * 0.62
      if (s.local.y > maxY) s.local.y = maxY
    }
    s.world.copy(s.local).applyQuaternion(camera.quaternion).add(camera.position)
    g.position.copy(s.world)

    // ---- orientation: face the viewer + user drag + inertial tumble ------
    if (!dr.active) {
      dr.yaw = MathUtils.damp(dr.yaw, 0, 3, dt)
      dr.pitch = MathUtils.damp(dr.pitch, 0, 3, dt)
    }
    s.userEuler.set(dr.pitch, dr.yaw, 0, 'YXZ')
    s.user.setFromEuler(s.userEuler)
    const tumble = reduced ? 0 : 1
    s.euler.set(
      tumble * (0.1 * wave(t, 13.1) + 0.05 * wave(t, 7.7, 1)),
      p.ry + tumble * (0.22 * wave(t, 17.3, 0.7) + 0.06 * wave(t, 9.9, 2.4)),
      tumble * (0.09 * wave(t, 11.3, 2) + 0.04 * wave(t, 6.9, 0.3)),
    )
    s.quat.setFromEuler(s.euler)
    g.quaternion.copy(camera.quaternion).multiply(s.user).multiply(s.quat)

    // ---- screen footprint, for right-click hit testing ------------------
    s.tmp.copy(s.world).project(camera)
    if (camDepth > 0.5 && Math.abs(s.tmp.x) < 1.2 && Math.abs(s.tmp.y) < 1.2) {
      const halfPx = ((ASTRONAUT_HEIGHT * 0.5) / (camDepth * tanHalf)) * (vh / 2)
      dr.hit = {
        x: ((s.tmp.x + 1) / 2) * size.width,
        y: ((1 - s.tmp.y) / 2) * vh,
        rx: halfPx * 0.6,
        ry: halfPx * 1.05,
      }
    } else {
      dr.hit = null
    }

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
          .applyQuaternion(s.inv.copy(s.user).multiply(s.quat).invert())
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
      s.tmp2.set(-1.6, 2.6, -7).applyQuaternion(camera.quaternion)
      rim.current.position.copy(s.world).add(s.tmp2)
    }
    if (fill.current) {
      s.tmp2.set(4.5, -2.5, 4).applyQuaternion(camera.quaternion)
      fill.current.position.copy(s.world).add(s.tmp2)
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
