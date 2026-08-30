import { useEffect, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import { MathUtils } from 'three'
import gsap from '../../lib/gsap'
import { scrollStore } from '../../lib/scrollStore'
import astronautUrl from '../../assets/Astronaut.glb?url'

useGLTF.preload(astronautUrl)

/* Flight path — normalised screen space (x ∈ [-1,1] across the viewport,
   y ∈ [-0.55,0.55] of the visible viewport height, s = scale factor 0→1).
   The astronaut starts tiny, settled in the About lane, and grows to full size
   as About scrolls in (a "travelling toward the viewer" reveal, no random
   spawn), then weaves LEFT (About) → RIGHT (Skills) → LEFT (Experience) →
   RIGHT (Projects) → LEFT (Education) → RIGHT (Contact), always in the empty
   lane opposite the section's text. */
const KEYFRAMES = [
  // About reveal start — tiny in the left lane (comes from far away).
  { t: 0.0, x: -0.46, y: 0.02, s: 0.06 },
  // About rest — full size, settled in the left lane.
  { t: 0.12, x: -0.46, y: 0.02, s: 1.0 },
  // Skills — right lane.
  { t: 0.3, x: 0.48, y: 0.03, s: 1.0 },
  // Experience — left lane.
  { t: 0.46, x: -0.44, y: -0.02, s: 1.0 },
  // Projects — right lane, dropped a touch.
  { t: 0.62, x: 0.46, y: -0.12, s: 1.0 },
  // Education — left lane.
  { t: 0.78, x: -0.44, y: 0.04, s: 1.0 },
  // Contact — right lane.
  { t: 0.92, x: 0.42, y: 0.1, s: 1.0 },
]

/* Model footprint: the GLB (a 3DS export, unit-less) measures ~74 world units
   tall at native scale. With the camera at z=8 / fov 50 the visible viewport
   is only ~7.5 units, so native scale fills the screen as giant shards. Scale
   down to ~1.5 units (~20% of viewport height) for a human-proportioned hero.
   The scrubbed `s` factor from the keyframes multiplies this to grow from
   small → full during the About reveal. */
const MODEL_SCALE = 0.02

/**
 * The travelling astronaut. A GSAP timeline scrubbed to overall page scroll
 * (About top → page bottom) drifts the model across the screen; on top it
 * gets continuous zero-g idle bobbing/rolling, plus a little extra tumble
 * that scales with scroll velocity (faster spin while scrolling, settles to
 * a slow tumble when stopped).
 */
export default function Astronaut() {
  const group = useRef(null)
  const { scene } = useGLTF(astronautUrl)

  /* Tween target: a plain object { x, y, s } driven by the scrubbed timeline
     (NEVER a Three.js ref — GSAP's DOM scope requires a real element). s is a
     scale factor (0→1) that grows from tiny to full during the About reveal. */
  const pose = useRef({ x: KEYFRAMES[0].x, y: KEYFRAMES[0].y, s: KEYFRAMES[0].s })

  /* Stable idle clock + smoothed scroll-velocity, decoupled from R3F's own
     clock and from GSAP/Lenis callback timing so the idle never fights them. */
  const elapsed = useRef(0)
  const smoothVel = useRef(0)

  /* Clone + scale the glTF scene once so tweens/reuse don't mutate the cache. */
  const model = scene.clone()

  /* Scrubbed flight-path timeline mapped onto a plain object. The scroll range
     starts at the TOP of About (top top) — i.e. once the Hero has fully
     scrolled past — so the fall-in plays as About fills the viewport, then the
     astronaut weaves across the rest of the page. Starting at `top top` (not
     `top bottom`) guarantees the model is never positioned in the Hero.
     NOTE: we tween pose.current (a plain JS object), never a Three.js ref
     — GSAP's DOM scope must be a real element, no `gsap.context(scope)` here. */
  useEffect(() => {
    const tl = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: {
        trigger: '#about',
        start: 'top top',
        end: 'max',
        scrub: 1,
        invalidateOnRefresh: true,
      },
    })

    gsap.set(pose.current, { x: KEYFRAMES[0].x, y: KEYFRAMES[0].y, s: KEYFRAMES[0].s })

    /* Build a contiguous timeline: each segment tweens pose from keyframe i to
       i+1 across the spacing between their `t` values (total duration = 1.0). */
    for (let i = 0; i < KEYFRAMES.length - 1; i += 1) {
      const a = KEYFRAMES[i]
      const b = KEYFRAMES[i + 1]
      tl.to(pose.current, { x: b.x, y: b.y, s: b.s, duration: b.t - a.t }, a.t)
    }

    /* Hold the final pose for the remainder of the scrub. */
    const last = KEYFRAMES[KEYFRAMES.length - 1]
    tl.to(pose.current, { x: last.x, y: last.y, s: last.s, duration: 0.08 }, last.t)

    return () => {
      tl.scrollTrigger?.kill()
      tl.kill()
    }
  }, [])

  /* Per-frame glide: GSAP scrub writes the *target* pose into pose.current
     on its own ticker; here we ONLY read it and softly damp the mesh toward it
     every R3F frame. The damping is what removes the frame-to-frame jitter
     from the two independent loops, while the internal idle clock (accumulated
     from `delta`) keeps the bob/tumble stable and decoupled from scroll timing. */
  useFrame((state, delta) => {
    const g = group.current
    if (!g || !delta) return
    const dt = Math.min(delta, 1 / 30)
    elapsed.current += dt
    const t = elapsed.current
    const vp = state.viewport
    const p = pose.current

    /* Smoothed scroll-velocity (per-frame damp) so the reaction is gliding,
       not stepping to whatever Lenis reported at the last scroll callback.
       λ=8 decays it quickly after you stop, so the spin settles smoothly. */
    const targetVel = Math.abs(scrollStore.velocity || 0)
    smoothVel.current = MathUtils.damp(smoothVel.current, targetVel, 8, dt)

    /* Map normalised pose → world space within the visible viewport. */
    const tx = p.x * (vp.width / 2) * 0.9
    const ty = p.y * vp.height * 1.1

    /* Target pose = scrubbed position + gentle idle bob (stable timebase). */
    const bx = tx + Math.sin(t * 0.55) * 0.3
    const by = ty + Math.sin(t * 0.8) * 0.28

    /* Continuous zero-g tumble: the base spin RATE advances forever with the
       internal elapsed clock (so it never stops, even at rest), layered on top
       of the lane pose. The rate eases up by only a gentle amount with
       (smoothed) scroll velocity for a subtle "reacting to motion" feel, then
       settles back to the steady idle speed. All terms are bounded — a small
       boost cap keeps the scroll reaction calm and smooth, never frantic. */
    const bonus = Math.min(0.1, smoothVel.current * 0.006)
    const rateX = 0.05 + bonus
    const rateY = 0.12 + bonus * 1.2
    const rateZ = 0.03 + bonus * 0.6
    const rx = t * rateX + Math.sin(t * 0.35) * 0.08
    const ry = t * rateY + Math.sin(t * 0.3) * 0.22 + p.x * 0.4
    const rz = t * rateZ + Math.sin(t * 0.22) * 0.07

    /* Target scale: the scrubbed `s` factor times the base model scale — grows
       from tiny → full during the About reveal (comes from far away). Damped
       so the growth is smooth, never a jump. */
    const targetScale = MODEL_SCALE * Math.max(0.0001, p.s)

    /* Damp the mesh toward the advancing targets — frame-rate independent,
       removes sub-frame stutter from the independent GSAP/R3F loops. Damping
       toward a target that keeps advancing over `t` yields continuous spin,
       never a static orientation. */
    g.position.x = MathUtils.damp(g.position.x, bx, 16, dt)
    g.position.y = MathUtils.damp(g.position.y, by, 16, dt)
    g.scale.x = MathUtils.damp(g.scale.x, targetScale, 14, dt)
    g.scale.y = MathUtils.damp(g.scale.y, targetScale, 14, dt)
    g.scale.z = MathUtils.damp(g.scale.z, targetScale, 14, dt)
    g.rotation.x = MathUtils.damp(g.rotation.x, rx, 10, dt)
    g.rotation.y = MathUtils.damp(g.rotation.y, ry, 10, dt)
    g.rotation.z = MathUtils.damp(g.rotation.z, rz, 10, dt)
  })

  return (
    <group
      ref={group}
      /* Initial scale = tiny (About reveal start); useFrame drives the real
         scrubbed scale each frame, growing to MODEL_SCALE as About enters. */
      scale={MODEL_SCALE * KEYFRAMES[0].s}
    >
      <primitive object={model} />
    </group>
  )
}
