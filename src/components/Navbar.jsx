import { useEffect, useRef, useState } from 'react'
import gsap, { ScrollTrigger } from '../lib/gsap'
import { getLenis, scrollToSection } from '../lib/smoothScroll'
import { NAV_LINKS } from '../data/content'
import { useTheme } from '../theme/themeContext'
import MagneticButton from './MagneticButton'

function SunIcon({ show }) {
  return (
    <svg
      className={`absolute h-[17px] w-[17px] transition-all duration-500 ${
        show ? 'rotate-0 scale-100 opacity-100' : '-rotate-90 scale-50 opacity-0'
      }`}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
    >
      <circle cx="12" cy="12" r="4.2" />
      <path d="M12 2.5v2.2M12 19.3v2.2M4.6 4.6l1.6 1.6M17.8 17.8l1.6 1.6M2.5 12h2.2M19.3 12h2.2M4.6 19.4l1.6-1.6M17.8 6.2l1.6-1.6" />
    </svg>
  )
}

function MoonIcon({ show }) {
  return (
    <svg
      className={`absolute h-[17px] w-[17px] transition-all duration-500 ${
        show ? 'rotate-0 scale-100 opacity-100' : 'rotate-90 scale-50 opacity-0'
      }`}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M20 14.54A8.5 8.5 0 0 1 9.46 4a8.5 8.5 0 1 0 10.54 10.54Z" />
    </svg>
  )
}

function ThemeToggle() {
  const { theme, toggle } = useTheme()
  const isLight = theme === 'light'

  return (
    <button
      type="button"
      onClick={toggle}
      data-cursor="hover"
      aria-label={isLight ? 'Switch to dark mode' : 'Switch to light mode'}
      className="relative inline-flex h-9 w-9 items-center justify-center rounded-full border border-line text-muted transition-colors hover:border-accent/50 hover:text-accent"
    >
      <SunIcon show={isLight} />
      <MoonIcon show={!isLight} />
    </button>
  )
}

/**
 * Fixed navbar with a blurred backdrop once you scroll, an active-section
 * indicator, a theme toggle, and a full-screen menu on mobile.
 */
export default function Navbar() {
  const [scrolled, setScrolled] = useState(false)
  const [active, setActive] = useState('')
  const [open, setOpen] = useState(false)
  const firstToggle = useRef(true)

  /* Scrolled state + active section tracking via ScrollTrigger */
  useEffect(() => {
    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        start: 24,
        end: 'max',
        onUpdate: (self) => setScrolled(self.scroll() > 20),
      })
      NAV_LINKS.forEach(({ id }) => {
        ScrollTrigger.create({
          trigger: `#${id}`,
          start: 'top center',
          end: 'bottom center',
          onToggle: (self) => {
            if (self.isActive) setActive(id)
          },
        })
      })
    })
    return () => ctx.revert()
  }, [])

  /* Pause Lenis while the mobile overlay is open (skip the initial mount) */
  useEffect(() => {
    if (firstToggle.current) {
      firstToggle.current = false
      return
    }
    const lenis = getLenis()
    if (open) lenis?.stop()
    else lenis?.start()
  }, [open])

  const goTo = (e, id) => {
    e?.preventDefault()
    if (open) {
      setOpen(false)
      getLenis()?.start()
    }
    scrollToSection(`#${id}`)
  }

  return (
    <>
      <header
        className={`fixed inset-x-0 top-0 z-40 transition-[background-color,border-color,backdrop-filter] duration-300 ${
          scrolled ? 'border-b border-line bg-bg/70 backdrop-blur-md' : 'border-b border-transparent'
        }`}
      >
        <div className="container-x flex h-16 items-center justify-between md:h-[74px]">
          {/* Logo */}
          <button
            onClick={() => scrollToSection(0)}
            className="h-display text-lg tracking-tight text-ink transition-colors hover:text-accent md:text-xl"
            aria-label="Back to top"
          >
            ANISH<span className="text-accent">.</span>
          </button>

          {/* Desktop links */}
          <nav className="hidden items-center gap-8 lg:flex">
            {NAV_LINKS.map((link) => (
              <button
                key={link.id}
                onClick={(e) => goTo(e, link.id)}
                className={`nav-link text-sm transition-colors ${
                  active === link.id ? 'active text-ink' : 'text-muted hover:text-ink'
                }`}
              >
                {link.label}
              </button>
            ))}
            <ThemeToggle />
            <MagneticButton
              as="button"
              onClick={(e) => goTo(e, 'contact')}
              className="rounded-full border border-accent/50 px-5 py-2 text-sm text-accent hover:bg-accent hover:text-bg"
            >
              Hire Me
            </MagneticButton>
          </nav>

          {/* Mobile: theme toggle + burger */}
          <div className="flex items-center gap-3 lg:hidden">
            <ThemeToggle />
            <button
              className="flex h-10 w-10 items-center justify-center"
              onClick={() => setOpen((o) => !o)}
              aria-label={open ? 'Close menu' : 'Open menu'}
              aria-expanded={open}
            >
              <div className={`burger ${open ? 'open' : ''}`}>
                <span />
                <span />
                <span />
              </div>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile full-screen menu (sibling so z-order is predictable) */}
      <div
        className={`fixed inset-0 z-30 flex flex-col items-center justify-center gap-2 bg-bg/95 backdrop-blur-xl transition-opacity duration-300 lg:hidden ${
          open ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0'
        }`}
      >
        {NAV_LINKS.map((link, i) => (
          <button
            key={link.id}
            onClick={(e) => goTo(e, link.id)}
            className={`h-display text-4xl tracking-tight transition-colors sm:text-5xl ${
              active === link.id ? 'grad-accent' : 'text-ink hover:text-accent'
            }`}
          >
            <span style={{ transitionDelay: `${open ? i * 40 : 0}ms` }}>{link.label}</span>
          </button>
        ))}
        <a
          href="mailto:anishani351@gmail.com"
          className="mt-6 rounded-full border border-accent/50 px-6 py-3 text-sm text-accent"
        >
          anishani351@gmail.com
        </a>
      </div>
    </>
  )
}