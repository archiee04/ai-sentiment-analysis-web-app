import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  // Relative asset paths: the build works at a domain root (Vercel) and under
  // a sub-path such as https://archiee04.github.io/ai-sentiment-analysis-web-app/
  base: './',
  plugins: [react(), tailwindcss()],
})
