# 3D model credits

## astronaut.glb / astronaut-mobile.glb

- **Model:** "Astronaut in Spacesuit" (rigged version)
- **Source:** https://grab3d.com/models/characters/astronaut-in-spacesuit/
- **Download:** https://grab3d.com/dl/astronaut-in-spacesuit-rigged/astronaut-in-spacesuit-rigged.glb
- **Author:** Grab3D (no individual creator credited)
- **License:** CC0 1.0 Universal (Public Domain Dedication) —
  https://creativecommons.org/publicdomain/zero/1.0/legalcode
  Attribution is not required. Per Grab3D's terms, the Grab3D name may not be
  used to suggest endorsement of this site.
- **Origin disclosure (from the package's LICENSE.txt):** AI-assisted — the
  base mesh and textures were generated with an image-to-3D tool (Meshy), then
  cleaned up, scaled, textured and checked in Blender.
- **Downloaded:** 2026-12-03

### Modifications made for this site

Optimized with glTF-Transform 4.5.1 (`gltf-transform optimize`):

| File | Triangles | Textures | Size |
|---|---|---|---|
| Original rigged GLB | 300,000 | 3 × 2048px JPEG | 13.99 MB |
| `astronaut.glb` (desktop) | 110,998 | 3 × 2048px WebP | 1.89 MB |
| `astronaut-mobile.glb` | 45,000 | 3 × 1024px WebP | 0.86 MB |

Steps: weld, meshoptimizer simplification, resample, prune, WebP texture
compression, Meshopt geometry compression (`EXT_meshopt_compression`,
`KHR_mesh_quantization`, `EXT_texture_webp`). The 24-bone skeleton and the
original `walk` / `run` clips are kept; the site animates the skeleton
procedurally (zero-gravity motion) instead of playing those clips.
