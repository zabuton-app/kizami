import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    include: ['tests/unit/**/*.test.ts'],
    environment: 'node',
    // Vitest empties CSS imports by default; the bundled Candy themes are
    // read as text (?raw), and the tests check what main installs.
    css: { include: [/docs\/themes\/.*\.css/] }
  }
})
