import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
// https://vite.dev/config/
export default defineConfig({
  plugins: [react(),tailwindcss()],
  server:{
    port:3000
  },
  build:{
    // Big screens and smart TVs often run old browsers that can't read oklch() colors.
    // This adds standard color fallbacks to the built CSS.
    cssTarget:'chrome99'
  }
})
