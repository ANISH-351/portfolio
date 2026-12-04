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

/* GPUs that can't hold a smooth frame rate on the full scene. Older Intel
   integrated chips (HD / UHD Graphics — not Iris or Arc), entry-level mobile
   GPUs, and software renderers start on the low tier. */
const WEAK_GPU =
  /swiftshader|llvmpipe|softpipe|basic render|software|intel.*\b(u?hd graphics|gma)\b|mali|powervr|videocore|adreno\D{0,6}[1-5]\d\d\b/
/* Capable integrated GPUs (Intel Iris / Xe, AMD APUs) start on medium. */
const MID_GPU = /intel(?!.*\barc\b)|radeon(\(tm\))? (vega|graphics)/

/** The GPU's name, lower-cased (unmasked where the browser allows it); '' if unknown. */
function gpuName() {
  try {
    const canvas = document.createElement('canvas')
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl')
    if (!gl) return ''
    const info = gl.getExtension('WEBGL_debug_renderer_info')
    const name = gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER)
    gl.getExtension('WEBGL_lose_context')?.loseContext()
    return String(name || '').toLowerCase()
  } catch {
    return ''
  }
}

export function detectTier() {
  if (typeof window === 'undefined') return 'high'
  // Manual override for testing: ?quality=low | medium | high
  const forced = new URLSearchParams(window.location.search).get('quality')
  if (forced && TIERS[forced]) return forced

  const media = (q) => window.matchMedia(q).matches
  const coarse = media('(pointer: coarse)')
  const small = media('(max-width: 1023px)')
  const cores = navigator.hardwareConcurrency || 4
  const memory = navigator.deviceMemory || 8
  const saveData = Boolean(navigator.connection?.saveData)
  const gpu = gpuName()

  if (saveData || cores <= 2 || memory <= 2 || WEAK_GPU.test(gpu)) return 'low'
  if (coarse || small) return cores <= 4 || memory <= 4 ? 'low' : 'medium'
  if (MID_GPU.test(gpu) || cores <= 4 || memory <= 4) return 'medium'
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
