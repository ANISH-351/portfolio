import { ScrollTrigger } from './gsap'
import { scrollStore } from './scrollStore'

/**
 * The scroll journey. Every section is a "stop" in space. The camera has two
 * poses per stop — `arrive` and `leave` — so it keeps drifting slowly while a
 * section is on screen, and travels between stops on the scroll in between:
 *
 *   keyframe:  0      1        2       3        4     …
 *              hero → about.a  about.b → skills.a skills.b …
 *
 * DOM markers (ScrollTriggers, created after every section's pins exist)
 * convert the page scroll position into a fractional keyframe index.
 */
export const SECTION_IDS = ['hero', 'about', 'skills', 'experience', 'projects', 'education', 'contact']
export const SECTION_LABELS = ['Home', 'About', 'Skills', 'Experience', 'Projects', 'Education', 'Contact']

export const arriveIndex = (k) => (k === 0 ? 0 : 2 * k - 1)
export const leaveIndex = (k) => (k === 0 ? 0 : 2 * k)
export const KEYFRAME_COUNT = 2 * SECTION_IDS.length - 1

/** Fractional keyframe index → fractional stop (arrive k = k, leave k = k + 0.5). */
export const stationOf = (param) => (param <= 0 ? 0 : (param + 1) / 2)

const markers = []
let active = 0
const listeners = new Set()

const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v)

function setActive(k) {
  if (k === active) return
  active = k
  listeners.forEach((fn) => fn())
}

export function subscribeActive(fn) {
  listeners.add(fn)
  return () => listeners.delete(fn)
}

export function getActive() {
  return active
}

function updateActive(scroll) {
  // A section becomes "current" once its top passes 55% of the viewport.
  const threshold = window.innerHeight * 0.45
  let k = 0
  for (let i = 1; i < markers.length; i += 1) {
    if (markers[i] && scroll >= markers[i].start + threshold) k = i
  }
  setActive(k)
}

/**
 * Creates the section markers. Call once every section has mounted (i.e. from
 * the App's effect, which runs after its children's). refreshPriority -1 makes
 * ScrollTrigger refresh these after all pins, so pin spacing is accounted for.
 */
export function initJourney() {
  const created = []
  SECTION_IDS.forEach((id, k) => {
    const el = document.getElementById(id)
    if (!el) return
    const marker = ScrollTrigger.create({
      trigger: el,
      start: 'top bottom',
      end: 'top top',
      refreshPriority: -1,
    })
    markers[k] = marker
    created.push(marker)
  })

  created.push(
    ScrollTrigger.create({
      start: 0,
      end: 'max',
      refreshPriority: -2,
      onUpdate: (self) => {
        scrollStore.progress = self.progress
        updateActive(self.scroll())
      },
      onRefresh: (self) => updateActive(self.scroll()),
    }),
  )

  return () => {
    created.forEach((st) => st.kill())
    markers.length = 0
  }
}

/** Page scroll (px) → fractional camera keyframe index. */
export function journeyParam(scroll) {
  const count = markers.length
  if (count < 2 || !markers[1]) return 0
  const max = ScrollTrigger.maxScroll(window)
  let holdStart = 0

  for (let k = 1; k < count; k += 1) {
    const marker = markers[k]
    if (!marker) continue
    const travelStart = Math.min(marker.start, max)
    const travelEnd = Math.min(marker.end, max)

    if (scroll < travelStart) {
      // Still drifting at the previous stop.
      const span = travelStart - holdStart
      const p = span > 1 ? clamp01((scroll - holdStart) / span) : 1
      return arriveIndex(k - 1) + (leaveIndex(k - 1) - arriveIndex(k - 1)) * p
    }
    if (scroll < travelEnd) {
      // Travelling from stop k-1 to stop k.
      const p = clamp01((scroll - travelStart) / Math.max(1, travelEnd - travelStart))
      return leaveIndex(k - 1) + (arriveIndex(k) - leaveIndex(k - 1)) * p
    }
    holdStart = travelEnd
  }

  const last = count - 1
  const span = max - holdStart
  const p = span > 1 ? clamp01((scroll - holdStart) / span) : 1
  return arriveIndex(last) + (leaveIndex(last) - arriveIndex(last)) * p
}
