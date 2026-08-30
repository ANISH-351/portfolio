import { useCallback, useEffect, useState } from 'react'
import { ThemeContext } from './themeContext'

function getInitialTheme() {
  if (typeof window === 'undefined') return 'dark'
  try {
    const stored = localStorage.getItem('anish-theme')
    if (stored === 'light' || stored === 'dark') return stored
    return window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark'
  } catch {
    return 'dark'
  }
}

/**
 * ThemeProvider — holds the theme in React state, mirrors it onto
 * <html data-theme>, and persists the choice. The no-FOUC script in
 * index.html already set data-theme before paint; this just stays in sync.
 */
export default function ThemeProvider({ children }) {
  const [theme, setTheme] = useState(getInitialTheme)

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    try {
      localStorage.setItem('anish-theme', theme)
    } catch {
      /* private mode / storage disabled — context only */
    }
  }, [theme])

  const toggle = useCallback(() => {
    setTheme((t) => (t === 'dark' ? 'light' : 'dark'))
  }, [])

  return <ThemeContext.Provider value={{ theme, toggle }}>{children}</ThemeContext.Provider>
}