import { useSyncExternalStore } from 'react'
import { getActive, subscribeActive } from '../lib/journey'

/** Index (into SECTION_IDS) of the section currently on screen. */
export default function useActiveSection() {
  return useSyncExternalStore(subscribeActive, getActive, () => 0)
}
