import { Suspense, lazy, useEffect, useRef } from 'react'
import gsap from '../lib/gsap'
import { scrollToSection } from '../lib/smoothScroll'
import useIsDesktop from '../hooks/useIsDesktop'
import portrait from '../assets/profile.png'
import portrait2 from '../assets/profile2.png'
import HeroPhotoGlitch from './HeroPhotoGlitch'

const FloatingLinesBackground = lazy(() => import('./three/FloatingLinesBackground'))

const NAME = 'ANISH'

/**
 * Hero — full-viewport section.
 * Layers (back → front): 3D background → spotlight → vignette → MASSIVE name
 * (behind everything) → cursor light → bottom-anchored standing portrait.
 * The name's top half peeks out above the photo for a layered depth effect;
 * photo fades into the scene near its head. Mouse parallax uses opposing
 * speeds + a lagging light blob; the scene scrubs away as you scroll on.
 */
export default function Hero({ ready }) {
  const section = useRef(null)

  const isDesktop = useIsDesktop()
  const quick = useRef({})

  /* --- Mouse parallax (desktop) --------------------------------------- */
  useEffect(() => {
    if (!isDesktop) return undefined

    const nameEl = section.current.querySelector('.hero-name-parallax')
    const photoEl = section.current.querySelector('.hero-photo-parallax')
    const lightEl = section.current.querySelector('.hero-light')

    quick.current = {
      nameX: gsap.quickTo(nameEl, 'x', { duration: 1.1, ease: 'power3' }),
      photoX: gsap.quickTo(photoEl, 'x', { duration: 1.1, ease: 'power3' }),
      photoY: gsap.quickTo(photoEl, 'y', { duration: 1.1, ease: 'power3' }),
      lightX: gsap.quickTo(lightEl, 'x', { duration: 1.6, ease: 'expo.out' }),
      lightY: gsap.quickTo(lightEl, 'y', { duration: 1.6, ease: 'expo.out' }),
    }

    const onMove = (e) => {
      const px = e.clientX / window.innerWidth - 0.5
      const py = e.clientY / window.innerHeight - 0.5
      quick.current.nameX(px * -22) // name drifts opposite → depth
      quick.current.photoX(px * 34) // photo shifts further → parallax gap
      quick.current.photoY(py * 18)
      quick.current.lightX(px * window.innerWidth * 0.38)
      quick.current.lightY(py * window.innerHeight * 0.3)
    }

    window.addEventListener('mousemove', onMove)
    return () => {
      window.removeEventListener('mousemove', onMove)
      // quickTo returns plain functions (no .kill) — kill via their targets.
      gsap.killTweensOf([nameEl, photoEl, lightEl])
    }
  }, [isDesktop])

  /* --- Entry + scroll-out timelines ----------------------------------- */
  useEffect(() => {
    if (!ready) return undefined

    const ctx = gsap.context(() => {
      const letters = section.current.querySelectorAll('.hero-letter')
      const ease = 'power4.out'

      /* ENTRY — name assembles, light blooms, portrait rises in */
      const tl = gsap.timeline({ defaults: { ease } })
      tl.fromTo(
        letters,
        { yPercent: 125, rotate: 5 },
        { yPercent: 0, rotate: 0, duration: 1.15, stagger: 0.06 },
        0,
      )
        .fromTo(
          '.hero-meta',
          { y: 22, opacity: 0 },
          { y: 0, opacity: 1, duration: 0.8, stagger: 0.1 },
          0.7,
        )
        .fromTo(
          '.hero-light-wrap',
          { opacity: 0 },
          { opacity: 1, duration: 1.4, ease: 'power2.out' },
          0.9,
        )
        .fromTo(
          '.hero-photo-scrollout',
          { y: 70, opacity: 0 },
          { y: 0, opacity: 1, duration: 1.3, ease: 'power3.out' },
          0.85,
        )
        .fromTo(
          '.hero-scroll-indicator',
          { opacity: 0, y: 12 },
          { opacity: 1, y: 0, duration: 0.8 },
          1.35,
        )

      /* SCROLL-OUT — the hero sinks/scales/blurs away as you scroll on */
      const st = gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: {
          trigger: section.current,
          start: 'top top',
          end: '+=130%',
          scrub: true,
        },
      })
      st.to(letters, { yPercent: -70, scale: 0.9, opacity: 0.12, filter: 'blur(10px)', stagger: 0.03 }, 0)
        .to('.hero-name-scrollout', { yPercent: -26 }, 0)
        .to('.hero-photo-scrollout', { scale: 0.94, y: 64, opacity: 0.2 }, 0)
        .to('.hero-meta', { opacity: 0, y: -30 }, 0)
        .to('.hero-light-wrap', { opacity: 0 }, 0)
        .to('.hero-bg3d', { scale: 1.3, y: '14%', opacity: 0.45, transformOrigin: 'center bottom' }, 0)
    }, section)

    return () => ctx.revert()
  }, [ready])

  return (
    <section id="hero" ref={section} className="relative h-[100svh] overflow-hidden">
      {/* Floating Lines background (desktop only, lazy + paused off-screen) */}
      <div className="hero-bg3d absolute inset-0 z-0 will-transform">
        {isDesktop ? (
          <Suspense fallback={null}>
            <FloatingLinesBackground />
          </Suspense>
        ) : (
          <div
            className="glow-disc absolute left-[18%] top-[30%] h-[70vmin] w-[70vmin]"
            style={{ opacity: 'var(--blob-opacity)' }}
            aria-hidden="true"
          />
        )}
      </div>

      {/* Spotlight + vignette pin the focus to the portrait */}
      <div className="absolute inset-0 z-[1]" style={{ background: 'var(--spotlight)' }} aria-hidden="true" />
      <div
        className="absolute inset-0 z-[1]"
        style={{ background: 'radial-gradient(ellipse at center, transparent 35%, var(--vignette) 88%)' }}
        aria-hidden="true"
      />

      {/* MASSIVE name — behind the photo, only its top half shows */}
      <div className="absolute inset-x-0 top-[24%] z-[2]">
        <div className="hero-name-scrollout will-transform">
          <h1
            aria-label="ANISH"
            className="hero-name-parallax h-display whitespace-nowrap text-center leading-[0.82] tracking-[-0.045em] text-ink/95"
            style={{ fontSize: 'clamp(4.6rem, 20vw, 25rem)' }}
          >
            {NAME.split('').map((letter, i) => (
              <span key={i} className="hero-letter-mask inline-block overflow-hidden align-top">
                <span aria-hidden="true" className="hero-letter inline-block will-transform">
                  {letter}
                </span>
              </span>
            ))}
          </h1>
        </div>
      </div>

      {/* Cursor light — lags behind the pointer, blooms behind the portrait */}
      <div className="absolute left-1/2 top-[62%] z-[5] -translate-x-1/2 -translate-y-1/2">
        <div className="hero-light-wrap">
          <div className="hero-light h-[min(95vw,760px)] w-[min(95vw,760px)]" />
        </div>
      </div>

      {/* Portrait — standing on the bottom edge */}
      <div className="absolute inset-x-0 bottom-0 z-[12] flex justify-center">
        <div className="hero-photo-scrollout will-transform">
          <div className="hero-photo-parallax">
            <div className="hero-photo-float">
              <figure className="relative">
                <HeroPhotoGlitch
                  primary={portrait}
                  secondary={portrait2}
                  imgClassName="block h-[min(64svh,68vh)] w-auto object-cover object-[center_12%] md:h-[74vh] lg:h-[82vh]"
                />
              </figure>
            </div>
          </div>
        </div>
      </div>

      {/* Kicker — top-left */}
      <div className="hero-meta absolute left-6 top-[92px] z-20 md:left-10">
        <p className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.3em] text-accent">
          <span className="h-1.5 w-1.5 rounded-full bg-accent" />
          Full Stack Developer
        </p>
        <p className="mt-2 font-mono text-[11px] uppercase tracking-[0.3em] text-muted">
          Coimbatore · Tamil Nadu
        </p>
      </div>

      {/* Subline — bottom-left */}
      <div className="hero-meta absolute bottom-8 left-6 z-20 md:left-10">
        <p className="font-mono text-[11px] uppercase tracking-[0.24em] text-muted md:text-xs">
          React / Next.js / Node.js / MySQL / MongoDB
        </p>
      </div>

      {/* Scroll indicator — bottom-right */}
      <button
        className="hero-scroll-indicator group absolute bottom-8 right-6 z-20 flex flex-col items-end gap-3 md:right-10"
        onClick={() => scrollToSection('#about')}
        aria-label="Scroll to About"
      >
        <span className="text-[10px] font-mono uppercase tracking-[0.35em] text-muted transition-colors group-hover:text-accent">
          Scroll
        </span>
        <span className="mouse-icon" />
      </button>
    </section>
  )
}