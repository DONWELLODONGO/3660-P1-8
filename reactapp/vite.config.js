import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// "base" is for DEPLOYMENT. When deployed under /p5 on the webhost,
// Vite will prefix all asset URLs with /p5/. In dev mode (npm run dev),
// the base is ignored and everything runs from /.
export default defineConfig({
  plugins: [react()],
  base: '/p5/',
})
