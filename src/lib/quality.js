/**
 * Device quality tiers. Decided once at startup from cheap signals; the 3D
 * scene additionally drops its pixel ratio at runtime if frames get slow.
 */
export const TIERS = {
  high: {
    dpr: 2,
    antialias: true,
    stars: 6000,
    farStars: 2600,
    galaxy: 22000,
    asteroids: 380,
    clouds: 12,
    planetTexture: 512,
    segments: 96,
    astronaut: '/models/astronaut.glb',
    shadows: true,
    bloom: true,
    physicalSuit: true,
    envResolution: 256,
  },
  medium: {
    dpr: 1.5,
    antialias: false,
    stars: 2600,
    farStars: 1200,
    galaxy: 9000,
    asteroids: 160,
    clouds: 7,
    planetTexture: 384,
    segments: 64,
    astronaut: '/models/astronaut-mobile.glb',
    shadows: false,
    bloom: false,
    physicalSuit: false,
    envResolution: 128,
  },
  low: {
    dpr: 1,
    antialias: false,
    stars: 1500,
    farStars: 700,
    galaxy: 5000,
    asteroids: 90,
    clouds: 5,
    planetTexture: 256,
    segments: 48,
    astronaut: '/models/astronaut-mobile.glb',
    shadows: false,
    bloom: false,
    physicalSuit: false,
    envResolution: 64,
  },
}

export function detectTier() {
  if (typeof window === 'undefined') return 'high'
  const media = (q) => window.matchMedia(q).matches
  const coarse = media('(pointer: coarse)')
  const small = media('(max-width: 1023px)')
  const cores = navigator.hardwareConcurrency || 4
  const memory = navigator.deviceMemory || 8
  const saveData = Boolean(navigator.connection?.saveData)

  if (saveData || cores <= 2 || memory <= 2) return 'low'
  if (coarse || small) return cores <= 4 || memory <= 4 ? 'low' : 'medium'
  return 'high'
}

export function canUseWebGL() {
  try {
    const canvas = document.createElement('canvas')
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl')
    if (!gl) return false
    gl.getExtension('WEBGL_lose_context')?.loseContext()
    return true
  } catch {
    return false
  }
}
