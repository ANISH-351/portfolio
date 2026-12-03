import { useEffect, useRef, useState } from 'react'
import gsap from '../../lib/gsap'
import useMediaQuery from '../../hooks/useMediaQuery'
import usePrefersReducedMotion from '../../hooks/usePrefersReducedMotion'

const BASE_FILTER = 'contrast(1.03) saturate(1.04)'
const TINT_R = 'sepia(1) saturate(6) hue-rotate(-60deg) brightness(1.15)'
const TINT_C = 'sepia(1) saturate(6) hue-rotate(170deg) brightness(1.05)'

const NOISE_URI =
  "url(\"data:image/svg+xml," +
  encodeURIComponent(
    "<svg xmlns='http://www.w3.org/2000/svg' width='180' height='180'>" +
      "<filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2' stitchTiles='stitch'/>" +
      "<feColorMatrix type='saturate' values='0'/></filter>" +
      "<rect width='100%' height='100%' filter='url(#n)' opacity='0.55'/></svg>",
  ) +
  "\")"

/* Top % of each horizontal slice; band height leaves a thin gap so the
   displacement reads as jagged glassy breaks rather than a solid column. */
const BANDS = [1, 15, 29, 43, 57, 71, 85]
const BAND_H = 13

const INTERVAL = 6000 + Math.floor(Math.random() * 1000) // 6–7s

const IMG_ABS =
  'absolute inset-0 h-full w-full object-cover object-[center_12%]'

/* profile.png and profile2.png share the same aspect ratio (0.75) and, in the
   box that hugs `primary`, there is no room for object-position to crop. The
   two sources differ in SUBJECT framing though: profile2's subject occupies
   only ~74% of its height (vs profile.png which is essentially full-bleed), so
   it renders noticeably smaller and "zoomed out" on the same box. To make the
   glitch swap read as the same photo, we zoom profile2 in until its subject
   fills the same vertical extent, anchored to the bottom edge (the subject's
   head then lands back at the top like profile.png). Tune SCALE/ZOOM_ORIGIN_X/Y
   to taste — horizontal subject offset between the two crops is ~5% of width,
   so a small X shift here helps the faces align too. */
const SECONDARY_ZOOM = {
  scale: 1.35, // 1 / (0.74 subject-height fraction of profile2)
  originX: 50, // % transform-origin; nudge left/right to align faces
  originY: 100, // % — bottom-anchored so the subject fills the height
}

/* Apply the same profile2 zoom to any layer that renders the SECONDARY so the
   glitch-burst frames match the resting frame's size. Burst layers show
   `images[burst]`, so the zoom applies only when the incoming image is the
   secondary (index 1) — the primary is the un-zoomed reference. */
function burstZoomStyle(index) {
  if (index !== 1) return {}
  return {
    transform: `scale(${SECONDARY_ZOOM.scale})`,
    transformOrigin: `${SECONDARY_ZOOM.originX}% ${SECONDARY_ZOOM.originY}%`,
  }
}

/**
 * Hero portrait that periodically glitch-cuts between two images (Into the
 * Spider-Verse style): RGB channel split, horizontal slice displacement,
 * noise/scanline flicker and brief accent colour aberration flashes, all
 * sequenced by GSAP at the end of a tight timer. The incoming image resolves
 * cleanly onto the same box/mask. Offscreen pausing keeps it from running in
 * the background; reduced-motion disables it entirely; small screens get a
 * lighter effect (strips + scanlines + resolve, no RGB/noise pass).
 *
 * NOTE: `primary`'s <img> keeps all sizing classNames and stays in normal
 * flow, so the wrapper hugs it exactly and the existing hero layout/masks are
 * untouched — everything else is layered over it absolutely.
 */
export default function HeroPhotoGlitch({
  primary,
  secondary,
  className = '',
  imgClassName = '',
}) {
  const wrap = useRef(null)
  const isDesktop = useMediaQuery('(min-width: 1024px) and (pointer: fine)')
  const reduced = usePrefersReducedMotion()

  const [current, setCurrent] = useState(0)
  const [burst, setBurst] = useState(null) // incoming image index, or null
  const images = [primary, secondary]

  /* Preload both so the swap never flashes blank/fills late. */
  useEffect(() => {
    images.forEach((src) => {
      if (typeof Image === 'undefined') return
      const img = new Image()
      img.src = src
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [primary, secondary])

  /* Pause the timer when the hero scrolls out of view. */
  const [inView, setInView] = useState(true)
  useEffect(() => {
    const el = wrap.current
    if (!el || typeof IntersectionObserver === 'undefined') {
      setInView(true)
      return undefined
    }
    const io = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { threshold: 0 })
    io.observe(el)
    return () => io.disconnect()
  }, [])

  /* Auto-switch loop. Re-keyed on `current` so each flip restarts the countdown. */
  useEffect(() => {
    if (!inView || reduced) return undefined
    const id = setInterval(() => {
      setBurst((prev) => (prev === null ? (current + 1) % images.length : prev))
    }, INTERVAL)
    return () => clearInterval(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inView, current, reduced])

  /* Glitch burst — a short, jagged GSAP timeline (no eased single tween). */
  useEffect(() => {
    if (burst === null) return undefined
    const q = gsap.utils.selector(wrap.current)
    const heavy = isDesktop

    const tl = gsap.timeline({
      defaults: { ease: 'none' },
      onComplete: () => {
        setBurst(null)
        setCurrent(burst)
      },
    })

    /* RGB channel split — brief, rapidly re-randomised offsets */
    if (heavy) {
      tl.to(q('.gs-rgb'), { opacity: 0.8, duration: 0.05 }, 0)
        .to(
          q('.gs-rgb-r'),
          { x: () => gsap.utils.random(12, 26), duration: 0.03, repeat: 3, repeatRefresh: true },
          0,
        )
        .to(
          q('.gs-rgb-c'),
          { x: () => -gsap.utils.random(12, 26), duration: 0.03, repeat: 3, repeatRefresh: true },
          0,
        )
        .to(q('.gs-rgb'), { x: 0, opacity: 0, duration: 0.03 }, 0.33)
    }

    /* Horizontal slice displacement — snappy, staggered jitter per strip */
    tl.to(
      q('.gs-strip'),
      {
        x: () => gsap.utils.random(-44, 44),
        duration: 0.04,
        repeat: 1,
        repeatRefresh: true,
        stagger: { each: 0.01, from: 'random' },
      },
      heavy ? 0.04 : 0,
    ).to(q('.gs-strip'), { x: 0, duration: 0.03, stagger: 0.006 }, 0.3)

    /* Noise/static flicker at the peak (desktop), scanlines always */
    if (heavy) {
      tl.to(q('.gs-noise'), { opacity: 0.75, duration: 0.02 }, 0.1)
        .to(q('.gs-noise'), { opacity: 0.08, duration: 0.02 }, 0.13)
        .to(q('.gs-noise'), { opacity: 0.6, duration: 0.02 }, 0.15)
        .to(q('.gs-noise'), { opacity: 0, duration: 0.05 }, 0.21)
    }
    tl.fromTo(q('.gs-scan'), { opacity: 0 }, { opacity: 0.45, duration: 0.02 }, 0.1).to(
      q('.gs-scan'),
      { opacity: 0, duration: 0.05 },
      0.2,
    )

    /* Colour aberration flashes synced to the neon palette */
    if (heavy) {
      tl.to(q('.gs-flash-c'), { opacity: 0.22, duration: 0.02 }, 0.06)
        .to(q('.gs-flash-c'), { opacity: 0, duration: 0.02 }, 0.09)
        .to(q('.gs-flash-m'), { opacity: 0.18, duration: 0.02 }, 0.26)
        .to(q('.gs-flash-m'), { opacity: 0, duration: 0.02 }, 0.29)
    }

    /* Resolution — force every glitch layer back to a clean, hidden resting
       state. The single visible image swap happens atomically in onComplete
       via the state flip (outgoing base → 0, incoming base → 1), so there is
       never a moment where two full photos are stacked. */
    tl.set(q('.gs-strip'), { x: 0 }, 0.36).set(q('.gs-scan'), { opacity: 0 }, 0.36)
    // RGB / noise / flash layers only exist in the heavy (desktop) variant —
    // don't target them otherwise (GSAP warns about empty targets).
    if (heavy) {
      tl.set(q('.gs-rgb'), { x: 0, opacity: 0 }, 0.36)
        .set(q('.gs-noise'), { opacity: 0 }, 0.36)
        .set(q('.gs-flash'), { opacity: 0 }, 0.36)
    }

    return () => tl.kill()
  }, [burst, isDesktop])

  return (
    <div ref={wrap} className={`photo-mask relative inline-block ${className}`}>
      <img
        src={primary}
        alt="Portrait of ANISH"
        draggable="false"
        loading="eager"
        decoding="async"
        className={imgClassName}
        style={{ opacity: current === 0 ? 1 : 0, filter: BASE_FILTER }}
      />
      <div className="absolute inset-0 overflow-hidden" aria-hidden="true">
        <img
          src={secondary}
          alt=""
          draggable="false"
          loading="eager"
          decoding="async"
          className="block h-full w-full object-cover object-[center_12%]"
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            objectPosition: 'center 12%',
            opacity: current === 1 ? 1 : 0,
            filter: BASE_FILTER,
            transform: `scale(${SECONDARY_ZOOM.scale})`,
            transformOrigin: `${SECONDARY_ZOOM.originX}% ${SECONDARY_ZOOM.originY}%`,
          }}
        />
      </div>

      {burst !== null && (
        <div className="absolute inset-0 overflow-hidden" aria-hidden="true">
          {isDesktop ? (
            <>
              <img
                src={images[burst]}
                alt=""
                draggable="false"
                decoding="async"
                className={`gs-rgb gs-rgb-r ${IMG_ABS}`}
                style={{
                  opacity: 0,
                  mixBlendMode: 'screen',
                  filter: TINT_R,
                  ...burstZoomStyle(burst),
                }}
              />
              <img
                src={images[burst]}
                alt=""
                draggable="false"
                decoding="async"
                className={`gs-rgb gs-rgb-c ${IMG_ABS}`}
                style={{
                  opacity: 0,
                  mixBlendMode: 'screen',
                  filter: TINT_C,
                  ...burstZoomStyle(burst),
                }}
              />
              <div
                className="gs-flash gs-flash-c absolute inset-0"
                style={{ opacity: 0, background: 'rgba(0,255,255,0.55)', mixBlendMode: 'overlay' }}
              />
              <div
                className="gs-flash gs-flash-m absolute inset-0"
                style={{ opacity: 0, background: 'rgba(255,0,255,0.55)', mixBlendMode: 'overlay' }}
              />
              <div
                className="gs-noise absolute inset-0"
                style={{
                  opacity: 0,
                  backgroundImage: NOISE_URI,
                  backgroundRepeat: 'repeat',
                  backgroundSize: '180px 180px',
                  mixBlendMode: 'overlay',
                }}
              />
            </>
          ) : null}

          <div
            className="gs-scan absolute inset-0"
            style={{
              opacity: 0,
              background:
                'repeating-linear-gradient(0deg, rgba(0,0,0,0.5) 0 1px, transparent 1px 3px)',
              mixBlendMode: 'overlay',
            }}
          />

          {BANDS.map((top, i) => (
            <div
              key={i}
              className="gs-strip absolute inset-0 will-change-transform"
              style={{ clipPath: `inset(${top}% 0 ${100 - top - BAND_H}% 0)` }}
            >
              <img
                src={images[burst]}
                alt=""
                draggable="false"
                decoding="async"
                className="h-full w-full object-cover object-[center_12%]"
                style={burstZoomStyle(burst)}
              />
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
