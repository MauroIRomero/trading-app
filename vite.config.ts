import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'

// In dev, the API/socket server runs on :4000 and Vite proxies to it,
// so the browser only ever talks to one origin.
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': 'http://localhost:4000',
      '/ws': { target: 'ws://localhost:4000', ws: true },
    },
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/setupTests.ts'],
    globals: true,
  },
})
