import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

// Register once for the whole app — every module should import gsap from here.
gsap.registerPlugin(ScrollTrigger)

export default gsap
export { ScrollTrigger }