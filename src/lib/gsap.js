import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

// Register once for the whole app — every module imports gsap from here.
gsap.registerPlugin(ScrollTrigger)

// Mobile browsers resize the viewport when the URL bar shows/hides. Don't
// re-measure every trigger for that — it causes jumps mid-scroll.
ScrollTrigger.config({ ignoreMobileResize: true })

export default gsap
export { ScrollTrigger }
