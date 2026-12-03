import { CONTACT, FOOTER, HERO } from '../../data/content'
import { handleAnchorClick } from '../../lib/smoothScroll'

export default function Footer() {
  return (
    <footer className="relative z-10 border-t border-white/10 bg-[#04050c]/85">
      <div className="container-x flex flex-col items-center justify-between gap-4 py-7 text-center text-xs text-muted sm:flex-row sm:text-left">
        <p className="font-orbit text-[11px] font-semibold tracking-[0.3em] text-ink">
          © {new Date().getFullYear()} {HERO.name}.
        </p>
        <p className="font-mono">{FOOTER.credit}</p>
        <div className="flex items-center gap-6">
          <a
            href={CONTACT.github}
            target="_blank"
            rel="noopener noreferrer"
            className="link-line text-ink/80 hover:text-ink"
          >
            @{CONTACT.githubHandle}
            <span className="sr-only"> on GitHub (opens in a new tab)</span>
          </a>
          <a href="#top" onClick={handleAnchorClick} className="link-line text-ink/80 hover:text-ink">
            Back to top ↑
          </a>
        </div>
      </div>
    </footer>
  )
}
