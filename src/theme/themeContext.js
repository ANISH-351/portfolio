import { createContext, useContext } from 'react'

/* Shared context so ThemeProvider.jsx (component-only export) plays nice
 * with Fast Refresh, and any component can call useTheme(). */
export const ThemeContext = createContext({ theme: 'dark', toggle: () => {} })

export function useTheme() {
  return useContext(ThemeContext)
}