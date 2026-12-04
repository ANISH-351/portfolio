import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { CatmullRomCurve3, MathUtils, Vector3 } from 'three'
import { KEYFRAME_COUNT, arriveIndex, getActive, journeyParam, stationOf } from '../../lib/journey'
import { scrollStore } from '../../lib/scrollStore'
import { cameraKeyframes } from './stations'

const BASE_FOV = 50

/**
 * Flies the camera along a smooth spline through every stop, driven by page
 * scroll. Adds mouse parallax and a small FOV "warp" kick when scrolling fast.
 * Reduced motion: the camera jumps straight to the current section's stop.
 */
export default function CameraRig({ reduced }) {
  const portrait = useThree((state) => state.size.width < state.size.height)

  const { posCurve, lookCurve } = useMemo(() => {
    const { positions, looks } = cameraKeyframes()
    return {
      posCurve: new CatmullRomCurve3(positions.map((p) => new Vector3(...p)), false, 'centripetal'),
      lookCurve: new CatmullRomCurve3(looks.map((p) => new Vector3(...p)), false, 'centripetal'),
    }
  }, [])

  const state = useRef({
    t: 0,
    init: false,
    px: 0,
    py: 0,
    speed: 0,
    lastY: 0,
    pos: new Vector3(),
    look: new Vector3(),
  })

  useEffect(() => {
    const onMove = (e) => {
      scrollStore.pointerX = (e.clientX / window.innerWidth) * 2 - 1
      scrollStore.pointerY = -((e.clientY / window.innerHeight) * 2 - 1)
    }
    window.addEventListener('pointermove', onMove, { passive: true })
    return () => window.removeEventListener('pointermove', onMove)
  }, [])

  useFrame(({ camera }, delta) => {
    // Real frame time (bounded only against long stalls, e.g. a background
    // tab), so the camera keeps pace with the scroll even when frames are slow.
    const dt = Math.min(delta, 0.5)
    const s = state.current
    const tmpPos = s.pos
    const tmpLook = s.look
    const scrollY = window.scrollY

    const target = reduced ? arriveIndex(getActive()) : journeyParam(scrollY)
    if (!s.init || reduced) {
      s.t = target
      s.lastY = scrollY
      s.init = true
    } else {
      s.t = MathUtils.damp(s.t, target, 4.5, dt)
    }
    scrollStore.stationFloat = stationOf(s.t)

    const u = MathUtils.clamp(s.t / (KEYFRAME_COUNT - 1), 0, 1)
    posCurve.getPoint(u, tmpPos)
    lookCurve.getPoint(u, tmpLook)

    if (!reduced) {
      s.px = MathUtils.damp(s.px, scrollStore.pointerX, 2.2, dt)
      s.py = MathUtils.damp(s.py, scrollStore.pointerY, 2.2, dt)
      tmpPos.x += s.px * 0.9
      tmpPos.y += s.py * 0.55
      tmpLook.x += s.px * 0.35
      tmpLook.y += s.py * 0.2

      const velocity = dt > 0 ? Math.abs(scrollY - s.lastY) / dt : 0
      s.speed = MathUtils.damp(s.speed, Math.min(velocity / 3200, 1), 3, dt)
    } else {
      s.speed = 0
    }
    s.lastY = scrollY
    scrollStore.warp = s.speed

    camera.position.copy(tmpPos)
    camera.lookAt(tmpLook)

    const fov = BASE_FOV + (portrait ? 10 : 0) + s.speed * 9
    if (Math.abs(camera.fov - fov) > 0.01) {
      camera.fov = fov
      camera.updateProjectionMatrix()
    }
  }, -1)

  return null
}
