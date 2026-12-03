import { SECTION_IDS, SECTION_LABELS } from '../../lib/journey'
import useActiveSection from '../../hooks/useActiveSection'

/**
 * Decorative "flight path" on the right edge (wide screens only): one dot per
 * stop, the current one glowing, with its name and number. Navigation itself
 * lives in the navbar, so this is hidden from assistive tech.
 */
export default function JourneyHUD() {
  const active = useActiveSection()
  const total = SECTION_IDS.length

  return (
    <div
      className="pointer-events-none fixed right-7 top-1/2 z-30 hidden -translate-y-1/2 xl:block"
      aria-hidden="true"
    >
      <div className="relative flex flex-col items-end gap-[18px]">
        <span className="absolute right-[3px] top-1 bottom-1 w-px bg-gradient-to-b from-white/0 via-white/15 to-white/0" />
        {SECTION_IDS.map((id, i) => (
          <div key={id} className="relative flex items-center gap-3">
            {i === active && (
              // Re-mounted on every arrival: flashes the stop name, then fades
              // so it never sits on top of section content.
              <span key={active} className="hud-label rounded-full bg-[#04050c]/70 px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.25em] text-cyan">
                {String(i + 1).padStart(2, '0')} / {String(total).padStart(2, '0')} · {SECTION_LABELS[i]}
              </span>
            )}
            <span className={`hud-dot ${i === active ? 'is-active' : ''} ${i < active ? 'is-past' : ''}`} />
          </div>
        ))}
      </div>
    </div>
  )
}
