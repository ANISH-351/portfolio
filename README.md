# ANISH — Portfolio

A deep-space, scroll-driven portfolio: one WebGL scene behind the page, a camera that flies to a new stop for every section, glassmorphism content on top.

## Stack
- **React 19 + Vite 8**
- **Three.js via @react-three/fiber + @react-three/drei** — one fixed canvas for the whole journey
- **GSAP + ScrollTrigger** — pins, scrubs, reveals; scroll position drives the camera
- **Lenis** — smooth scrolling, synced to ScrollTrigger
- **Tailwind CSS v4** — design tokens in `src/index.css` (`@theme`)

## Quick start
```bash
npm install
npm run dev      # local dev server
npm run build    # production build → dist/
npm run preview  # preview the production build
```

## The journey
| Section | 3D stop | Scroll behaviour |
|---|---|---|
| Hero | Ringed planet + spiral galaxy + starfield | Name assembles after the loader; camera departs on scroll |
| About | — (the astronaut arrives beside the text) | Pinned (desktop): lines light up one by one, stats count up |
| Skills | Core star, one orbit per skill group, one moon per skill | Pinned (desktop): groups light up in turn, row + orbit together |
| Experience | Asteroid belt | Timeline line draws, points light up |
| Projects | Nebula | Pinned horizontal gallery (desktop), cards swing in from depth |
| Education | Ringed icy moon | Cards hinge in |
| Contact | Planet horizon, sun rising over the rim | Calm finale + call to action; the astronaut waves |

## The astronaut
A rigged, PBR astronaut (`public/models/astronaut.glb`, `astronaut-mobile.glb` for phones — CC0, see [`public/models/CREDITS.md`](public/models/CREDITS.md)) travels with the camera through every section.

- **Zero-g motion** (`components/three/astronaut/zeroGRig.js`) — drives the 24-bone skeleton procedurally: NASA's microgravity "neutral body posture" plus slow, never-repeating drift on every joint, clamped to human joint limits (elbows/knees bend one way) and heavily damped. Hands curl at the wrist (the glove has no finger bones). The head turns toward the cursor.
- **Choreography** (`astronaut/choreography.js`) — a GSAP timeline, scrubbed by the ScrollTrigger-driven journey, glides it between screen lanes beside each section's content; it reaches out and waves at Contact.
- **Look** — ACES Filmic tone mapping, a hard sun with soft shadows + dim cool fill + rim light that follow it, a GPU-generated HDR environment for visor/metal reflections, subtle bloom on highlights (desktop). Quality adapts to the measured frame rate: bloom, then shadows, then resolution are dropped on slower machines.
- To swap the model: any humanoid GLB with Mixamo/Meshy-style bone names (`Hips`, `Spine…`, `LeftArm`, `LeftForeArm`, `LeftUpLeg`, `LeftLeg`, …) works; the rig reads its bind pose and scale automatically.

## Make it yours
- **Content** — everything lives in `src/data/content.js`. TODOs there: `CONTACT.linkedin`, `CONTACT.resume`, `PROJECTS[].image` (hidden on the site until filled in).
- **Portrait** — `src/assets/profile.png` (+ `profile2.png` for the glitch swap) in the About crew card.
- **Colours / fonts** — `@theme` in `src/index.css`.
- **Camera path / object placement** — `src/components/three/stations.js`.

## Structure
```
src/
  data/content.js             all editable content
  lib/
    journey.js                section markers → camera keyframe (scroll → space)
    motion.js                 shared gsap.matchMedia setup + reveal helpers
    smoothScroll.js           Lenis + anchor navigation
    loading.js                loader progress (three-free, shared with the 3D chunk)
    quality.js                device tiers (high / medium / low) + WebGL check
    scrollStore.js            tiny shared store DOM ↔ WebGL
  components/
    sections/                 Hero, About, Skills, Experience, Projects, Education, Contact, Footer
    ui/                       Loader, Navbar, JourneyHUD, CursorGlow, MagneticButton, TiltCard, SectionHeading, HeroPhotoGlitch
    three/                    SpaceCanvas (lazy), CameraRig, Starfield, Galaxy, Nebula, Planet,
                              HeroPlanet, SkillOrbits, AsteroidBelt, AcademyMoon, Horizon,
                              SpaceEnvironment, Effects
    three/astronaut/          Astronaut (companion + lights), AstronautModel, zeroGRig, choreography
public/models/                astronaut GLBs + CREDITS.md
```

## Performance, mobile & accessibility
- three.js + the scene are a separate lazy chunk loaded behind the loader; first paint ships only the app bundle.
- One canvas, pixel ratio capped at 2 (1.5 / 1 on lower tiers) and lowered automatically if frames drop; stars and particles are single-draw-call point clouds, asteroids and skill moons are instanced; stops far from the camera are hidden; textures are baked once; shaders compile behind the loader; GPU resources are disposed on unmount.
- Phones / low-end devices: fewer particles, the lighter astronaut model (45k triangles, 1024px textures), no shadows or bloom, no live glass blur, no pins (sections stack).
- `prefers-reduced-motion`: no smooth scroll, pins, fly-through, cursor effects or reveals — the canvas renders a still frame per section.
- Semantic landmarks, skip link, visible focus rings, accessible mobile menu (Escape / focus trap), AA text contrast.

## Deploy
Static site — `npm run build` and serve `dist/`. Works on Vercel as-is.
