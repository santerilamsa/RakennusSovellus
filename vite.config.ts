import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  build: {
    // three.js (~750 kB) on yksi kirjasto omassa, laiskasti ladattavassa paketissaan.
    chunkSizeWarningLimit: 800,
  },
})
