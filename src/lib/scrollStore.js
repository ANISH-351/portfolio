/**
 * Tiny shared, mutable store so DOM-side code (GSAP / ScrollTrigger) and the
 * WebGL loop (React Three Fiber) can talk without React re-renders.
 */
export const scrollStore = {
  /** 0 → 1 over the whole page. */
  progress: 0,
  /** Smoothed position of the camera along the journey, in "stops" (0 = hero … 6.5 = contact). */
  stationFloat: 0,
  /** 0 → 1 "warp" amount from scroll speed (stars stretch, FOV kicks). */
  warp: 0,
  /** Highlighted skill group (index into SKILL_GROUPS), -1 = none. */
  skillActive: -1,
  /** Pointer position, normalised to -1 … 1. */
  pointerX: 0,
  pointerY: 0,
}
