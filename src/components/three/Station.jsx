import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { scrollStore } from '../../lib/scrollStore'

/**
 * Wraps one stop's 3D content and hides it while the camera is far away, so
 * the renderer only draws what can actually be seen (fewer draw calls).
 *   ahead  — how many stops before arrival it becomes visible. Objects that
 *            would otherwise sit behind the previous section's text use a
 *            small value, so they only appear once the camera sets off.
 *   behind — how long it stays visible after the camera has passed.
 */
export default function Station({ index, ahead = 1.6, behind = 1.6, children }) {
  const ref = useRef(null)

  useFrame(() => {
    const f = scrollStore.stationFloat
    if (ref.current) ref.current.visible = f > index - ahead && f < index + behind
  }, -0.5)

  return <group ref={ref}>{children}</group>
}
