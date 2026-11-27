import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// ShopSphere - Vite configuration
// Dev server runs on 5174 (TaskFlow uses 5173) and proxies /api to the
// Express backend on port 5001.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5174,
    proxy: {
      '/api': {
        target: 'http://localhost:5001',
        changeOrigin: true,
      },
    },
  },
  // `npm run preview` should behave like the dev server for the demo API.
  preview: {
    port: 4173,
    proxy: {
      '/api': {
        target: 'http://localhost:5001',
        changeOrigin: true,
      },
    },
  },
})
