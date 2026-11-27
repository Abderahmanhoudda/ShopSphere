import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'

// ShopSphere - Vitest configuration (unit + component tests, jsdom)
export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/setup-tests.ts'],
    include: ['src/**/*.test.{ts,tsx}'],
  },
})
