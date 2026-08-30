# ANISH — Portfolio

A modern, premium, scroll-driven portfolio built with React + Vite, GSAP ScrollTrigger, React Three Fiber, Tailwind CSS v4, and Lenis smooth scrolling.

## Stack
- **React 19 + Vite 8**
- **GSAP + ScrollTrigger** — scroll reveals, scrubbed hero exit, self-drawing timeline, pinned horizontal project gallery
- **Three.js via @react-three/fiber + @react-three/drei** — distorted hero sphere, particle shimmer, contact ring echo
- **Tailwind CSS v4** — design tokens live in `src/index.css` under `@theme`
- **Lenis** — buttery smooth scrolling, synced to ScrollTrigger

## Quick start
```bash
npm install
npm run dev      # local dev server
npm run build    # production build → dist/
npm run preview  # preview the production build
```

## Make it yours
- **Portrait** — replace `src/assets/profile.png` with your photo (it's the image wired into `Hero.jsx`).
- **Content** — every section reads from `src/data/content.js`: about lines, skills, experience, projects, education, contact.
- **Theme** — accent colors, fonts, and glows are CSS variables in `src/index.css` (`--color-accent`, `--color-accent-2`, `--color-accent-3`, backgrounds, shadows).

## Structure
```
src/
  data/content.js            all editable content
  lib/gsap.js                GSAP + ScrollTrigger (registered once)
  lib/smoothScroll.js        Lenis setup + scrollToSection helper
  lib/scrollStore.js         scroll progress shared with WebGL
  hooks/                     useIsDesktop, useInView, usePrefersReducedMotion
  components/
    Navbar.jsx  Hero.jsx  About.jsx  Skills.jsx  Experience.jsx
    Projects.jsx  Education.jsx  Contact.jsx
    Preloader.jsx  CustomCursor.jsx  MagneticButton.jsx  TiltCard.jsx  MaskReveal.jsx
    three/HeroBackground.jsx  three/ContactBackground.jsx
```

## Performance & degradation
- WebGL scenes are **lazy-loaded**, desktop-only (`min-width: 1024px` + fine pointer), capped at `dpr 1.6`, and pause their frameloop when off-screen.
- Mobile/touch gets lighter **CSS parallax** glows instead of WebGL.
- `prefers-reduced-motion` users skip the preloader and smooth scrolling.
- Animated elements use `will-change` and only `transform`/`opacity`/`filter`.

## Deploy
Any static host works — `npm run build` then serve `dist/`. Vercel & Netlify are drop-in friendly.