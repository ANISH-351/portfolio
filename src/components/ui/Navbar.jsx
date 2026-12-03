import { useEffect, useRef, useState } from 'react'
import { ScrollTrigger } from '../../lib/gsap'
import { SECTION_IDS } from '../../lib/journey'
import { getLenis, handleAnchorClick } from '../../lib/smoothScroll'
import { CONTACT, HERO, NAV_LINKS } from '../../data/content'
import useActiveSection from '../../hooks/useActiveSection'

/**
 * Fixed navbar. Turns into a glass bar once you scroll, highlights the
 * section you're in, and opens an accessible full-screen menu on mobile
 * (Escape closes it, focus stays inside while open, then returns).
 */
export default function Navbar() {
  const active = useActiveSection()
  const activeId = SECTION_IDS[active]
  const [scrolled, setScrolled] = useState(false)
  const [open, setOpen] = useState(false)
  const toggleRef = useRef(null)
  const menuRef = useRef(null)
  const wasOpen = useRef(false)

  useEffect(() => {
    const st = ScrollTrigger.create({
      start: 40,
      end: 'max',
      onToggle: (self) => setScrolled(self.isActive),
    })
    return () => st.kill()
  }, [])

  // Menu open: pause smooth scroll, lock page, trap focus, close on Escape.
  useEffect(() => {
    if (!open) {
      if (wasOpen.current) {
        getLenis()?.start()
        document.documentElement.style.overflow = ''
        toggleRef.current?.focus()
      }
      wasOpen.current = false
      return undefined
    }
    wasOpen.current = true
    getLenis()?.stop()
    document.documentElement.style.overflow = 'hidden'

    const menu = menuRef.current
    const focusables = () => [...menu.querySelectorAll('a[href]')]
    focusables()[0]?.focus()

    const onKey = (e) => {
      if (e.key === 'Escape') {
        setOpen(false)
        return
      }
      if (e.key !== 'Tab') return
      const items = [toggleRef.current, ...focusables()]
      const first = items[0]
      const last = items[items.length - 1]
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault()
        last.focus()
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault()
        first.focus()
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open])

  const onNavigate = (e) => {
    if (open) {
      setOpen(false)
      getLenis()?.start()
      document.documentElement.style.overflow = ''
      wasOpen.current = false
    }
    handleAnchorClick(e)
  }

  return (
    <>
      <header className="fixed inset-x-0 top-0 z-50 pt-3 md:pt-4">
        <div
          className={`container-x flex h-14 items-center justify-between rounded-full px-3 transition-[background-color,border-color,box-shadow,backdrop-filter] duration-500 md:h-16 md:px-5 ${
            scrolled
              ? 'border border-white/10 bg-[#070918]/80 shadow-[0_10px_40px_-12px_rgba(0,0,0,0.8)] backdrop-blur-md'
              : 'border border-transparent'
          }`}
        >
          <a
            href="#top"
            onClick={onNavigate}
            className="group flex items-center gap-2 rounded-full px-2 py-1 font-orbit text-sm font-bold tracking-[0.35em] text-ink"
            aria-label={`${HERO.name} — back to top`}
          >
            <span className="h-2 w-2 rounded-full bg-cyan shadow-[0_0_10px_#22d3ee] transition-transform duration-300 group-hover:scale-150" />
            {HERO.name}
          </a>

          <nav aria-label="Primary" className="hidden lg:block">
            <ul className="flex items-center gap-1">
              {NAV_LINKS.map((link) => {
                const isActive = activeId === link.id
                return (
                  <li key={link.id}>
                    <a
                      href={`#${link.id}`}
                      onClick={onNavigate}
                      aria-current={isActive ? 'location' : undefined}
                      className={`relative rounded-full px-4 py-2 text-sm transition-colors duration-300 ${
                        isActive ? 'bg-white/[0.07] text-ink' : 'text-muted hover:text-ink'
                      }`}
                    >
                      {link.label}
                      <span
                        className={`absolute bottom-1 left-1/2 h-[3px] w-[3px] -translate-x-1/2 rounded-full bg-cyan shadow-[0_0_8px_#22d3ee] transition-opacity duration-300 ${
                          isActive ? 'opacity-100' : 'opacity-0'
                        }`}
                        aria-hidden="true"
                      />
                    </a>
                  </li>
                )
              })}
            </ul>
          </nav>

          <a
            href={`mailto:${CONTACT.email}`}
            className="hidden rounded-full border border-cyan/40 px-5 py-2 text-sm font-medium text-cyan transition-colors duration-300 hover:border-cyan hover:bg-cyan/10 lg:inline-flex"
          >
            Say hello
          </a>

          <button
            ref={toggleRef}
            type="button"
            className="relative flex h-11 w-11 items-center justify-center rounded-full lg:hidden"
            onClick={() => setOpen((v) => !v)}
            aria-label={open ? 'Close menu' : 'Open menu'}
            aria-expanded={open}
            aria-controls="mobile-menu"
          >
            <span
              className={`absolute h-px w-6 bg-ink transition-transform duration-300 ${open ? 'rotate-45' : '-translate-y-[4px]'}`}
            />
            <span
              className={`absolute h-px w-6 bg-ink transition-transform duration-300 ${open ? '-rotate-45' : 'translate-y-[4px]'}`}
            />
          </button>
        </div>
      </header>

      <div
        id="mobile-menu"
        ref={menuRef}
        role="dialog"
        aria-modal="true"
        aria-label="Site menu"
        hidden={!open}
        className="fixed inset-0 z-40 flex flex-col justify-center bg-[#04050c]/95 px-8 backdrop-blur-xl lg:hidden"
        data-lenis-prevent
      >
        <nav aria-label="Mobile">
          <ul className="space-y-1">
            {NAV_LINKS.map((link, i) => (
              <li key={link.id}>
                <a
                  href={`#${link.id}`}
                  onClick={onNavigate}
                  aria-current={activeId === link.id ? 'location' : undefined}
                  className={`flex items-baseline gap-4 py-2 font-display text-4xl font-semibold tracking-tight transition-colors sm:text-5xl ${
                    activeId === link.id ? 'grad-text' : 'text-ink hover:text-cyan'
                  }`}
                >
                  <span className="font-mono text-xs text-dim">0{i + 1}</span>
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <a
          href={`mailto:${CONTACT.email}`}
          className="mt-10 self-start rounded-full border border-cyan/50 px-6 py-3 text-sm text-cyan"
        >
          {CONTACT.email}
        </a>
      </div>
    </>
  )
}
