import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import { fileURLToPath } from 'node:url'

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./vitest.setup.ts'],
    include: ['src/**/*.test.{ts,tsx}'],
  },
  resolve: {
    // fileURLToPath, not URL.pathname: on Windows the latter yields "/D:/..."
    // with a leading slash, which breaks module resolution.
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
})
