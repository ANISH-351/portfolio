import { Matrix4, Quaternion, Vector3 } from 'three'
import { STOPS, anchoredPosition } from './stations'

/* Shared by the black hole shader and the astronaut (which falls into it). */
export const BH_WORLD_SCALE = 0.45 // world units per Schwarzschild radius
export const BH_SHADOW_RADIUS = 2.6 // apparent shadow radius, in Schwarzschild radii
const ELEVATION = (13 * Math.PI) / 180 // the viewer sits 13° above the disk plane
const ROLL = -0.16 // slight tilt of the disk on screen

/**
 * World placement of the black hole for the current layout: centre, disk
 * normal, world scale and the local↔world matrices. The disk keeps a fixed
 * orientation in space, chosen so the Skills camera sees it 13° from edge-on.
 */
export function blackHoleFrame(wide) {
  const center = new Vector3(...anchoredPosition(2, 'orbits', wide))
  const scale = BH_WORLD_SCALE * (wide ? 1 : 0.8)
  const toCamera = new Vector3(...STOPS[2].a).sub(center).normalize()
  const right = new Vector3().crossVectors(toCamera, new Vector3(0, 1, 0)).normalize()
  const up = new Vector3().crossVectors(right, toCamera).normalize()
  const normal = up.multiplyScalar(Math.cos(ELEVATION)).addScaledVector(toCamera, Math.sin(ELEVATION)).normalize()
  normal.applyAxisAngle(toCamera, ROLL)
  const xAxis = new Vector3().crossVectors(normal, toCamera).normalize()
  const zAxis = new Vector3().crossVectors(xAxis, normal).normalize()
  const rotation = new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(xAxis, normal, zAxis))
  const localToWorld = new Matrix4().compose(center, rotation, new Vector3(scale, scale, scale))
  return {
    center,
    normal,
    xAxis,
    zAxis,
    scale,
    shadowRadius: BH_SHADOW_RADIUS * scale,
    localToWorld,
    worldToLocal: localToWorld.clone().invert(),
  }
}
