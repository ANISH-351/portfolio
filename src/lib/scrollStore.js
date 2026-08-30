/**
 * Lightweight shared store so DOM-side code (GSAP/Lenis) can hand scroll
 * progress + velocity to the WebGL loop (React Three Fiber) and to fixed
 * UI layers (progress bar, scroll companion) without prop drilling.
 */
export const scrollStore = {
  progress: 0,
  velocity: 0,
  direction: 0,
}