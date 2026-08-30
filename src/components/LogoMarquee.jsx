import { useEffect, useRef } from 'react'
import {
  SiBootstrap,
  SiElectron,
  SiExpress,
  SiFigma,
  SiGit,
  SiGithub,
  SiJavascript,
  SiMongodb,
  SiMysql,
  SiNextdotjs,
  SiNodedotjs,
  SiReact,
  SiRedux,
  SiTailwindcss,
  SiVercel,
} from 'react-icons/si'
import gsap from '../lib/gsap'
import usePrefersReducedMotion from '../hooks/usePrefersReducedMotion'

/* Brand colors — icons render grayscale until hovered, then light up. */
const ROW_A = [
  { name: 'React', color: '#61dafb', Icon: SiReact },
  { name: 'Next.js', color: '#e5e7eb', Icon: SiNextdotjs },
  { name: 'Node.js', color: '#83cd29', Icon: SiNodedotjs },
  { name: 'Express', color: '#e5e7eb', Icon: SiExpress },
  { name: 'MongoDB', color: '#47a248', Icon: SiMongodb },
  { name: 'MySQL', color: '#4479a1', Icon: SiMysql },
  { name: 'Redux', color: '#764abc', Icon: SiRedux },
  { name: 'Tailwind', color: '#38bdf8', Icon: SiTailwindcss },
  { name: 'Bootstrap', color: '#7952b3', Icon: SiBootstrap },
]

const ROW_B = [
  { name: 'Figma', color: '#f24e1e', Icon: SiFigma },
  { name: 'Git', color: '#f05032', Icon: SiGit },
  { name: 'GitHub', color: '#e5e7eb', Icon: SiGithub },
  { name: 'Electron', color: '#47848f', Icon: SiElectron },
  { name: 'Vercel', color: '#e5e7eb', Icon: SiVercel },
  { name: 'JavaScript', color: '#f7df1e', Icon: SiJavascript },
  { name: 'React', color: '#61dafb', Icon: SiReact },
]

function Item({ name, color, Icon }) {
  return (
    <span className="group/logo flex shrink-0 items-center gap-3 px-7" data-cursor="hover">
      <Icon
        color={color}
        className="h-7 w-7 grayscale opacity-70 transition-all duration-300 group-hover/logo:-translate-y-0.5 group-hover/logo:scale-110 group-hover/logo:grayscale-0 group-hover/logo:opacity-100"
      />
      <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-muted transition-colors duration-300 group-hover/logo:text-ink">
        {name}
      </span>
    </span>
  )
}

function Row({ items }) {
  const items2 = [...items, ...items]
  return (
    <div className="flex w-max gap-0 py-4" aria-hidden={false}>
      {items2.map((item, i) => (
        <Item key={`${item.name}-${i}`} {...item} />
      ))}
    </div>
  )
}

/**
 * LogoMarquee — two full-bleed tech tickers drifting in opposite directions.
 * Pauses on hover; each frame ends on the identical duplicate so the loop
 * is seamless.
 */
export default function LogoMarquee() {
  const root = useRef(null)
  const rowA = useRef(null)
  const rowB = useRef(null)
  const reduced = usePrefersReducedMotion()

  useEffect(() => {
    if (reduced) return undefined

    let tweens = []
    const ctx = gsap.context(() => {
      tweens = [
        gsap.to(rowA.current, { xPercent: -50, duration: 44, ease: 'none', repeat: -1 }),
        gsap.to(rowB.current, { xPercent: 50, duration: 52, ease: 'none', repeat: -1 }),
      ]
    }, root)

    const el = root.current
    const pause = () => tweens.forEach((t) => t.pause())
    const play = () => tweens.forEach((t) => t.resume())
    el.addEventListener('mouseenter', pause)
    el.addEventListener('mouseleave', play)

    return () => {
      el.removeEventListener('mouseenter', pause)
      el.removeEventListener('mouseleave', play)
      ctx.revert()
    }
  }, [reduced])

  return (
    <div ref={root} className="marquee-mask relative overflow-hidden">
      <div ref={rowA} className="will-transform">
        <Row items={ROW_A} />
      </div>
      <div ref={rowB} className="will-transform">
        <Row items={ROW_B} />
      </div>
    </div>
  )
}