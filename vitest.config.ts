import { resolve } from 'node:path'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

// The renderer's `@` alias (electron.vite.config.ts). The node project needs it
// too: some of its tests import App.tsx, which reaches the renderer components.
const alias = { '@': resolve('src/renderer') }

export default defineConfig({
  test: {
    projects: [
      {
        resolve: { alias },
        test: {
          name: 'node',
          include: ['tests/unit/**/*.test.ts'],
          environment: 'node',
          // Vitest empties CSS imports by default; the bundled Candy themes are
          // read as text (?raw), and the tests check what main installs.
          css: { include: [/docs\/themes\/.*\.css/] }
        }
      },
      {
        // Renderer components in a DOM, with the renderer's `@` alias.
        plugins: [react()],
        resolve: { alias },
        test: {
          name: 'renderer',
          include: ['tests/renderer/**/*.test.tsx'],
          environment: 'happy-dom',
          setupFiles: ['./tests/renderer/setup.ts']
        }
      }
    ]
  }
})
