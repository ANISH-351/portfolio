import gsap from '../../../lib/gsap'

/**
 * Where the astronaut floats at each stop, in screen terms relative to the
 * camera: nx / ny ∈ [-1, 1] across the visible frame, depth = distance from
 * the camera, ry = body yaw (0 = facing the viewer). Lanes keep it beside —
 * never on top of — each section's text.
 */
const LANES_WIDE = [
  { nx: 0.72, ny: 0.5, depth: 26, ry: -0.35 }, // hero — far off, near the planet
  { nx: 0.8, ny: -0.06, depth: 8.6, ry: -0.5 }, // about — right lane
  { nx: 0.76, ny: 0.4, depth: 11.5, ry: -0.35 }, // skills — above the orbits
  { nx: -0.62, ny: 0.04, depth: 7.8, ry: 0.55 }, // experience — left, by the belt
  { nx: 0.78, ny: 0.58, depth: 12, ry: -0.3 }, // projects — top right, above the cards
  { nx: -0.62, ny: -0.28, depth: 8.4, ry: 0.5 }, // education — lower left, by the moon
  { nx: 0.86, ny: -0.27, depth: 8.8, ry: -0.6 }, // contact — right, waving over the horizon
]

/* Phones / portrait: text spans the width, so stay small and low. */
const LANES_NARROW = [
  { nx: 0.45, ny: 0.55, depth: 30, ry: -0.3 },
  { nx: 0.42, ny: -0.66, depth: 12, ry: -0.45 },
  { nx: -0.42, ny: -0.66, depth: 12.5, ry: 0.4 },
  { nx: 0.42, ny: -0.66, depth: 12, ry: -0.45 },
  { nx: -0.4, ny: -0.66, depth: 13, ry: 0.4 },
  { nx: 0.42, ny: -0.66, depth: 12, ry: -0.45 },
  { nx: 0.4, ny: -0.56, depth: 11, ry: -0.6 },
]

export const STOP_COUNT = LANES_WIDE.length

export function lanesFor(wide) {
  return wide ? LANES_WIDE : LANES_NARROW
}

/**
 * A paused GSAP timeline over the journey (time = camera stop, 0 … 6.5).
 * While a section is on screen (stop k → k+0.5) the astronaut holds its
 * lane; while the camera travels (k+0.5 → k+1) it glides to the next one.
 * The caller scrubs it with the ScrollTrigger-driven journey position.
 *
 * The hero follows the same rule: the camera reports stop 0.5 as soon as the
 * page leaves the very top (see stationOf), so its lane must hold until 0.5 —
 * otherwise the astronaut sits halfway to About whenever you're back at the top.
 */
export function createChoreography(wide) {
  const lanes = lanesFor(wide)
  const pose = { ...lanes[0] }
  const tl = gsap.timeline({ paused: true, defaults: { ease: 'sine.inOut' } })
  for (let k = 0; k < lanes.length - 1; k += 1) {
    tl.to(pose, { ...lanes[k + 1], duration: 0.5 }, k + 0.5)
  }
  tl.to({}, { duration: 0.5 }, lanes.length - 1) // hold through the last stop
  return { tl, pose, lanes }
}
