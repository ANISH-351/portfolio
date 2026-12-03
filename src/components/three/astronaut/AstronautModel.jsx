import { useEffect, useLayoutEffect, useRef } from 'react'
import { useThree } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import { MeshPhysicalMaterial, Vector3 } from 'three'
import { loading } from '../../../lib/loading'
import { createZeroGRig } from './zeroGRig'

/* Height of the astronaut in scene units (feet to top of helmet). The model
   is measured from its own skeleton, so export units don't matter. */
export const ASTRONAUT_HEIGHT = 3.0

/**
 * Desktop material upgrade: the suit is one PBR material (fabric, metal rings
 * and the gold visor share textures). Swap it for a MeshPhysicalMaterial and
 * add a glossy clearcoat only where the metalness map says "metal", so the
 * visor and fittings get crisp environment reflections while the fabric stays
 * matte.
 */
function toPhysical(source) {
  const material = new MeshPhysicalMaterial()
  for (const key of [
    'name',
    'map',
    'normalMap',
    'normalScale',
    'roughnessMap',
    'metalnessMap',
    'roughness',
    'metalness',
    'color',
    'aoMap',
    'aoMapIntensity',
    'emissive',
    'emissiveMap',
    'emissiveIntensity',
    'side',
  ]) {
    if (source[key] !== undefined && source[key] !== null) {
      const value = source[key]
      if (value && typeof value.clone === 'function' && !value.isTexture) material[key] = value.clone()
      else material[key] = value
    }
  }
  material.clearcoat = 1
  material.clearcoatRoughness = 0.06
  material.envMapIntensity = 1.15
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <lights_physical_fragment>',
      '#include <lights_physical_fragment>\n\tmaterial.clearcoat *= smoothstep( 0.45, 0.85, metalnessFactor );',
    )
  }
  material.customProgramCacheKey = () => 'astronaut-metal-clearcoat'
  return material
}

/**
 * Loads the rigged astronaut (Meshopt-compressed GLB, WebP textures), centres
 * its pivot on the hips, sets up shadows/materials, builds the zero-g rig and
 * pre-compiles its shaders before telling the loading screen it's ready.
 */
export default function AstronautModel({ url, shadows = false, physical = false, onReady }) {
  const { scene } = useGLTF(url, false, true)
  const gl = useThree((state) => state.gl)
  const camera = useThree((state) => state.camera)
  const rootScene = useThree((state) => state.scene)
  const pivot = useRef(null)
  const model = useRef(null)

  useLayoutEffect(() => {
    const root = model.current
    if (!root) return undefined
    const replaced = []

    root.traverse((obj) => {
      if (!obj.isMesh) return
      obj.castShadow = shadows
      obj.receiveShadow = shadows
      obj.frustumCulled = false // skinned + animated: bind-pose bounds don't apply
      if (physical && !obj.material.isMeshPhysicalMaterial) {
        replaced.push([obj, obj.material])
        obj.material = toPhysical(obj.material)
      } else {
        obj.material.envMapIntensity = 1.1
      }
    })

    const rig = createZeroGRig(root)

    // Size from the skeleton, pivot on the hips, and face the viewer (+Z)
    // whichever way it was exported.
    if (rig) {
      root.updateMatrixWorld(true)
      const local = (bone) => root.worldToLocal(new Vector3().setFromMatrixPosition(bone.matrixWorld))
      const { Hips, LeftFoot, RightFoot } = rig.bones
      const top = rig.bones.head_end || rig.bones.Head
      const hipPos = local(Hips)
      const feetY = Math.min(local(LeftFoot ?? Hips).y, local(RightFoot ?? Hips).y)
      const height = Math.max(1e-4, (top ? local(top).y : hipPos.y * 2) - feetY)
      pivot.current.scale.setScalar(ASTRONAUT_HEIGHT / height)
      root.position.set(-hipPos.x, -hipPos.y, -hipPos.z)
      if (rig.frame.FWD.z < 0) pivot.current.rotation.y = Math.PI
    }

    onReady?.(rig, pivot.current.rotation.y !== 0)

    let cancelled = false
    const finish = () => {
      if (!cancelled) loading.done('model')
    }
    if (gl.compileAsync) gl.compileAsync(root, camera, rootScene).then(finish, finish)
    else finish()

    return () => {
      cancelled = true
      rig?.reset()
      onReady?.(null, false)
      replaced.forEach(([mesh, original]) => {
        mesh.material.dispose()
        mesh.material = original
      })
    }
  }, [shadows, physical, gl, camera, rootScene, onReady])

  // Free the GLB's GPU resources when the scene goes away.
  useEffect(
    () => () => {
      scene.traverse((obj) => {
        if (!obj.isMesh) return
        obj.geometry?.dispose()
        const materials = Array.isArray(obj.material) ? obj.material : [obj.material]
        materials.forEach((m) => {
          Object.values(m).forEach((v) => v?.isTexture && v.dispose())
          m.dispose()
        })
      })
      useGLTF.clear(url)
    },
    [scene, url],
  )

  return (
    <group ref={pivot}>
      <primitive ref={model} object={scene} />
    </group>
  )
}
