import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    // three.js core ships as a single ~730 kB ES module that can't be split
    // any further. It's only ever loaded lazily (behind the loading screen),
    // never on first paint, so the limit is raised just enough to cover it.
    chunkSizeWarningLimit: 760,
    rolldownOptions: {
      // Build-speed diagnostics (time spent in the Tailwind plugin) — not
      // actionable for the app itself.
      checks: { pluginTimings: false },
      output: {
        codeSplitting: {
          // three.js in its own long-lived chunk (cached across deploys). It has
          // no dependencies, so nothing from the first-paint bundle gets pulled
          // in with it — it stays lazy.
          groups: [{ name: 'three-core', test: /node_modules[\\/]three[\\/]/ }],
        },
      },
    },
  },
})
