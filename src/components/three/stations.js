import { scrollStore } from '../../lib/scrollStore'

/**
 * Where the camera is at each stop of the journey (see lib/journey.js).
 * `a` = arrival pose, `b` = where it has drifted to by the time the section
 * scrolls away. `la` / `lb` = matching look-at targets. The path heads into
 * -Z with gentle side-to-side swings; each stop's 3D object sits off to one
 * side of the path, so the camera flies *past* it to reach the next stop.
 */
export const STOPS = [
  { id: 'hero', a: [0, 0, 12], la: [0, 0, 0] },
  { id: 'about', a: [-1.5, 1, -26], la: [-0.9, 0.8, -38], b: [-1.8, 1.2, -29], lb: [-1.2, 1, -41] },
  { id: 'skills', a: [1.5, -1, -62], la: [2.4, -1.1, -74], b: [1.8, -0.8, -64.5], lb: [2.7, -1, -76.5] },
  { id: 'experience', a: [-1, 1.5, -100], la: [-2, 1.4, -112], b: [-1.3, 1.9, -108], lb: [-2.3, 1.7, -120] },
  { id: 'projects', a: [0.5, 0, -140], la: [0.5, 0, -152], b: [0.8, 0.4, -170], lb: [0.8, 0.3, -182] },
  { id: 'education', a: [-1, -1, -200], la: [-1.8, -1.2, -212], b: [-1.3, -0.8, -203], lb: [-2.1, -1, -215] },
  { id: 'contact', a: [0, 1.5, -240], la: [0, 0.3, -254], b: [0, 1.7, -243], lb: [0, 0.9, -257] },
]

/**
 * Object placement relative to its stop's arrival camera. Wide screens put the
 * object beside the text column; tall / narrow screens put it below the path
 * (still clear of the camera) so it peeks up behind the stacked content.
 */
const OFFSETS = {
  heroPlanet: { wide: [6.8, -2.4, -18], narrow: [0.8, -7.2, -20] },
  astronaut: { wide: [4.1, -0.3, -9.8], narrow: [0.4, -3.4, -11] },
  orbits: { wide: [5.4, -0.2, -12.5], narrow: [0, -4.9, -15] },
  belt: { wide: [-8.6, -0.6, -20], narrow: [-0.6, -6.8, -18] },
  moon: { wide: [-6.8, -0.4, -12], narrow: [0.4, -4.8, -14] },
}

export function anchoredPosition(stopIndex, key, wide) {
  const base = STOPS[stopIndex].a
  const offset = OFFSETS[key][wide ? 'wide' : 'narrow']
  return [base[0] + offset[0], base[1] + offset[1], base[2] + offset[2]]
}

/** Camera positions + look targets in keyframe order (hero, about.a, about.b, …). */
export function cameraKeyframes() {
  const positions = []
  const looks = []
  STOPS.forEach((stop, k) => {
    positions.push(stop.a)
    looks.push(stop.la)
    if (k > 0) {
      positions.push(stop.b)
      looks.push(stop.lb)
    }
  })
  return { positions, looks }
}

/** True while the camera is within `range` stops of `index` (used to skip work). */
export const isNear = (index, range = 1.6) => Math.abs(scrollStore.stationFloat - index) < range

/** The giant planet under the Contact stop (shared by Horizon + astronaut collision). */
export const HORIZON_PLANET = { center: [0, -66, -258], radius: 61 }
