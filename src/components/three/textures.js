import {
  CanvasTexture,
  DataTexture,
  LinearFilter,
  LinearMipmapLinearFilter,
  RGBAFormat,
  RepeatWrapping,
  SRGBColorSpace,
} from 'three'
import { fbm3, smoothstep } from './noise'

function hexToRgb(hex) {
  const value = Number.parseInt(hex.replace('#', ''), 16)
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255]
}

const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]

/* ------------------------------------------------------------------------ */
/* Shared soft radial glow (sprites: suns, halos, galaxy core).             */
let glowTexture = null

export function getGlowTexture() {
  if (glowTexture) return glowTexture
  const size = 128
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2)
  g.addColorStop(0, 'rgba(255,255,255,1)')
  g.addColorStop(0.16, 'rgba(255,255,255,0.6)')
  g.addColorStop(0.42, 'rgba(255,255,255,0.16)')
  g.addColorStop(1, 'rgba(255,255,255,0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, size, size)
  glowTexture = new CanvasTexture(canvas)
  glowTexture.colorSpace = SRGBColorSpace
  return glowTexture
}

export function disposeSharedTextures() {
  glowTexture?.dispose()
  glowTexture = null
}

/* ------------------------------------------------------------------------ */
/* Nebula cloud puff: white with fractal alpha, tinted by the sprite color. */
export function makeCloudTexture(seed, size = 256) {
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')
  const image = ctx.createImageData(size, size)
  const data = image.data

  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const nx = x / size
      const ny = y / size
      const dx = nx - 0.5
      const dy = ny - 0.5
      const r = Math.sqrt(dx * dx + dy * dy) * 2
      const falloff = Math.max(0, 1 - r)
      const n = fbm3(nx * 3.4, ny * 3.4, seed * 1.7, seed, 5)
      const alpha = Math.min(1, Math.max(0, (n - 0.32) * 2.4)) * falloff * falloff
      const i = (y * size + x) * 4
      data[i] = 255
      data[i + 1] = 255
      data[i + 2] = 255
      data[i + 3] = alpha * 255
    }
  }

  ctx.putImageData(image, 0, 0)
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  return texture
}

/* ------------------------------------------------------------------------ */
/**
 * Bake a seamless equirectangular gas-giant texture. Noise is sampled on the
 * sphere surface (not the flat map), so there is no seam and no pole pinch.
 * surface = { seed, colors: [deep, mid, light, accent], bands, turbulence, storms }
 */
export function bakePlanetTexture(surface, width = 512) {
  const height = width / 2
  const { seed, colors, bands = 7, turbulence = 0.6, storms = 0.35 } = surface
  const [deep, mid, light, accent] = colors.map(hexToRgb)
  const data = new Uint8Array(width * height * 4)

  for (let y = 0; y < height; y += 1) {
    const lat = ((y + 0.5) / height - 0.5) * Math.PI
    const py = Math.sin(lat)
    const ring = Math.cos(lat)
    for (let x = 0; x < width; x += 1) {
      const lon = ((x + 0.5) / width) * Math.PI * 2
      const px = Math.cos(lon) * ring
      const pz = Math.sin(lon) * ring

      const n = fbm3(px * 2.4 + 10, py * 2.4 + 10, pz * 2.4 + 10, seed, 4)
      const band = 0.5 + 0.5 * Math.sin((py * bands + (n - 0.5) * turbulence * 8) * Math.PI)
      const s = fbm3(px * 6 + 3, py * 6 + 3, pz * 6 + 3, seed + 5, 2)

      let c = mix(deep, mid, band)
      c = mix(c, light, smoothstep(0.52, 0.8, n) * 0.65)
      c = mix(c, accent, smoothstep(0.6, 0.78, s) * storms)

      const i = (y * width + x) * 4
      data[i] = c[0]
      data[i + 1] = c[1]
      data[i + 2] = c[2]
      data[i + 3] = 255
    }
  }

  const texture = new DataTexture(data, width, height, RGBAFormat)
  texture.colorSpace = SRGBColorSpace
  texture.wrapS = RepeatWrapping
  texture.magFilter = LinearFilter
  texture.minFilter = LinearMipmapLinearFilter
  texture.generateMipmaps = true
  texture.anisotropy = 4
  texture.needsUpdate = true
  return texture
}
