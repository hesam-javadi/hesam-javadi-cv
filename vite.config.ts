import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { staticHtml } from './scripts/static-html.ts'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), staticHtml()],
  server: {
    host: '0.0.0.0',
    port: 5173,
    strictPort: true,
    // Atomic file writes on Windows are sometimes missed by native watching.
    watch: { usePolling: true, interval: 250 },
  },
})
