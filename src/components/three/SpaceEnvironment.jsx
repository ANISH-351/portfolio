import { Environment, Lightformer } from '@react-three/drei'

/**
 * Reflections only (never drawn as the background): a small HDR environment
 * rendered once from light panels — a hot sun panel, a faint blue planet
 * glow from below and a cool rim strip. Generated on the GPU at startup, so
 * there's no HDRI file to download, and it matches the scene's real lights.
 */
export default function SpaceEnvironment({ resolution = 256 }) {
  return (
    <Environment resolution={resolution} frames={1} background={false} environmentIntensity={0.85}>
      <Lightformer form="rect" color="#fff4e2" intensity={6} position={[-6, 6, 5]} scale={[5, 5, 1]} target={[0, 0, 0]} />
      <Lightformer form="ring" color="#3b6cf6" intensity={0.9} position={[0, -7, 2]} scale={10} target={[0, 0, 0]} />
      <Lightformer form="rect" color="#a5f3fc" intensity={2} position={[3, 2, -7]} scale={[3, 9, 1]} target={[0, 0, 0]} />
      <Lightformer form="rect" color="#c4b5fd" intensity={0.6} position={[7, 1, 2]} scale={[2, 6, 1]} target={[0, 0, 0]} />
    </Environment>
  )
}
