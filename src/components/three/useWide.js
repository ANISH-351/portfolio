import { useThree } from '@react-three/fiber'

/** Landscape vs portrait canvas — decides where each stop's object sits. */
export default function useWide() {
  return useThree((state) => state.size.width / Math.max(1, state.size.height) >= 1.05)
}
