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

/* How far the figure reaches from its origin on screen — measured from the
 * model across its whole range of tumble, limb motion and the contact wave. */
const REACH_UP = 0.58 * ASTRONAUT_HEIGHT
const REACH_DOWN = 0.7 * ASTRONAUT_HEIGHT
const REACH_SIDE = 0.42 * ASTRONAUT_HEIGHT
const DRIFT_X = 0.42 // amplitude of the sideways drift below
const DRIFT_Y = 0.36 // amplitude of the vertical drift below
const EDGE_PX = 12 // breathing room from the screen edges (and under the header)
const AROUND = Array.from({ length: 16 }, (_, i) => [Math.cos((i / 16) * TAU), Math.sin((i / 16) * TAU)])

/** Clamp, or the midpoint when the range has collapsed. */
const keepWithin = (v, lo, hi) => (lo > hi ? (lo + hi) / 2 : Math.min(hi, Math.max(lo, v)))

/**
 * Camera-space x / y range, at `depth` from the camera, inside which every
 * part of the figure stays on screen: clear of the edges and below the header.
 */
function screenBox(out, depth, tanHalf, aspect, vh, header) {
  const halfH = tanHalf * depth
  const unit = (2 * halfH) / vh // world units per CSS pixel at this depth
  out.maxX = halfH * aspect - EDGE_PX * unit - REACH_SIDE
  out.minX = -out.maxX
  out.maxY = halfH - (header + EDGE_PX) * unit - REACH_UP
  out.minY = -halfH + EDGE_PX * unit + REACH_DOWN
  return out
}

/** The nearest depth at which the whole figure (plus room to move) fits on screen. */
function fitDepth(tanHalf, aspect, vw, vh, header) {
  const tall = (REACH_UP + REACH_DOWN) / (2 * tanHalf * Math.max(0.2, 1 - (header + 2 * EDGE_PX) / vh))
  const across = REACH_SIDE / (tanHalf * aspect * Math.max(0.2, 1 - (2 * EDGE_PX) / vw))
  return Math.max(tall, across) * 1.3
}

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

/** True if the camera-space point is outside every planet (plus margin). */
function isClear(x, y, z, planets) {
  for (const o of planets) {
    const dx = x - o.x
    const dy = y - o.y
    const dz = z - o.z
    if (dx * dx + dy * dy + dz * dz < o.R2) return false
  }
  return true
}

/**
 * If the target `q` (camera space) is inside a planet, slide it sideways / up
 * / down — at the same depth, so it never balloons toward the lens — to the
 * nearest clear spot that is still fully on screen (`box`). The last chosen
 * direction is slightly preferred so it doesn't flicker between equal options.
 * If no on-screen spot is clear, it stays put: staying visible wins.
 */
function avoidPlanets(q, planets, box, s) {
  if (isClear(q.x, q.y, q.z, planets)) {
    s.avoid = -1
    return false
  }
  let best = Infinity
  let bestI = -1
  let bx = q.x
  let by = q.y
  for (let i = 0; i < AROUND.length; i += 1) {
    const [ux, uy] = AROUND[i]
    // Walk out along (ux, uy) until clear of every planet's slice at this depth.
    let t = 0
    for (let pass = 0; pass < 3; pass += 1) {
      let moved = false
      for (const o of planets) {
        const dz = q.z - o.z
        const rho2 = o.R2 - dz * dz
        if (rho2 <= 0) continue
        const dx = q.x + ux * t - o.x
        const dy = q.y + uy * t - o.y
        const dd = dx * dx + dy * dy
        if (dd >= rho2) continue
        const b = dx * ux + dy * uy
        t += Math.sqrt(b * b - dd + rho2) - b + 0.01
        moved = true
      }
      if (!moved) break
    }
    const x = q.x + ux * t
    const y = q.y + uy * t
    if (x < box.minX || x > box.maxX || y < box.minY || y > box.maxY) continue
    if (!isClear(x, y, q.z, planets)) continue
    const cost = i === s.avoid ? t * 0.85 : t
    if (cost < best) {
      best = cost
      bestI = i
      bx = x
      by = y
    }
  }
  if (bestI < 0) return false
  s.avoid = bestI
  q.x = bx
  q.y = by
  return true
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
    box: { minX: 0, maxX: 0, minY: 0, maxY: 0 },
    planets: [],
    planetsFor: null,
    avoid: -1,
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
    // Tracking (position, drag return, head look) runs on real time so the
    // astronaut keeps pace with the scroll even on slow GPUs; the animation
    // clock is bounded so a long stall doesn't jump the pose.
    const step = Math.min(delta, 0.5)
    const dt = Math.min(delta, 0.1)
    const s = sim.current
    const dr = drag.current
    s.t += dt * (reduced ? 0.55 : 1)
    const t = s.t

    // ---- choreography: lane for the current point of the journey --------
    const stop = reduced ? getActive() : scrollStore.stationFloat
    choreo.tl.time(MathUtils.clamp(stop, 0, choreo.tl.duration()))
    const p = choreo.pose

    const tanHalf = Math.tan(MathUtils.degToRad(camera.fov / 2))
    const aspect = camera.aspect
    const vh = Math.max(1, size.height)
    const header = headerBottom.current
    // Small / squat screens: step back just enough that the figure fits.
    const depth = Math.max(p.depth, fitDepth(tanHalf, aspect, Math.max(1, size.width), vh, header))
    const halfH = tanHalf * depth
    const halfW = halfH * aspect

    // The lane, held far enough inside the frame that the drift can never
    // carry any part of the figure off screen or under the header.
    const drift = reduced ? 0 : 1
    let box = screenBox(s.box, depth, tanHalf, aspect, vh, header)
    const laneX = keepWithin(p.nx * halfW * 0.92, box.minX + DRIFT_X * drift, box.maxX - DRIFT_X * drift)
    const laneY = keepWithin(p.ny * halfH, box.minY + DRIFT_Y * drift, box.maxY - DRIFT_Y * drift)
    const tx = laneX + drift * (0.3 * wave(t, 9.1) + 0.12 * wave(t, 6.3, 1))
    const ty = laneY + drift * (0.26 * wave(t, 11.7, 2) + 0.1 * wave(t, 7.1, 0.4))
    const tz = -depth + drift * (0.4 * wave(t, 8.3, 0.5) + 0.15 * wave(t, 12.9, 2.2))

    // Never inside a planet: planets in camera space, then slide the target
    // around them to the nearest spot that is still fully on screen.
    s.inv.copy(camera.quaternion).invert()
    if (s.planetsFor !== obstacles) {
      s.planets = obstacles.map((o) => ({ c: o.c, R2: (o.r + BODY) ** 2, x: 0, y: 0, z: 0 }))
      s.planetsFor = obstacles
    }
    for (const o of s.planets) {
      s.tmp.copy(o.c).sub(camera.position).applyQuaternion(s.inv)
      o.x = s.tmp.x
      o.y = s.tmp.y
      o.z = s.tmp.z
    }
    s.target.set(tx, ty, tz)
    box = screenBox(s.box, -tz, tanHalf, aspect, vh, header)
    const pushed = avoidPlanets(s.target, s.planets, box, s)
    s.target.x = keepWithin(s.target.x, box.minX, box.maxX)
    s.target.y = keepWithin(s.target.y, box.minY, box.maxY)

    // Damped in camera space (so it never lags behind a moving camera).
    if (!s.init || reduced) {
      s.local.copy(s.target)
      s.init = true
    } else {
      const lambda = pushed ? 5 : 2.2
      s.local.x = MathUtils.damp(s.local.x, s.target.x, lambda, step)
      s.local.y = MathUtils.damp(s.local.y, s.target.y, lambda, step)
      s.local.z = MathUtils.damp(s.local.z, s.target.z, lambda, step)
    }

    // Final guard: whatever the motion, the whole figure stays on screen.
    const camDepth = -s.local.z
    if (camDepth > 0.1) {
      box = screenBox(s.box, camDepth, tanHalf, aspect, vh, header)
      s.local.x = keepWithin(s.local.x, box.minX, box.maxX)
      s.local.y = keepWithin(s.local.y, box.minY, box.maxY)
    }
    s.world.copy(s.local).applyQuaternion(camera.quaternion).add(camera.position)
    g.position.copy(s.world)

    // ---- orientation: face the viewer + user drag + inertial tumble ------
    if (!dr.active) {
      dr.yaw = MathUtils.damp(dr.yaw, 0, 3, step)
      dr.pitch = MathUtils.damp(dr.pitch, 0, 3, step)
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
      s.look.yaw = MathUtils.damp(s.look.yaw, lookYaw, 2, step)
      s.look.pitch = MathUtils.damp(s.look.pitch, lookPitch, 2, step)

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
