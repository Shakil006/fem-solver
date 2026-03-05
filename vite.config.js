import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
export default defineConfig({
  plugins: [react()],
  base: '/fem-solver/',
  build: {
    outDir: 'dist'
  }
})