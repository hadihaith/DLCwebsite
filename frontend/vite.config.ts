import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// BASE_PATH is set by the GitHub Pages workflow (e.g. /DLCwebsite) and is empty on a custom domain.
export default defineConfig({
  base: `${process.env.BASE_PATH ?? ''}/`,
  plugins: [react(), tailwindcss()],
})
