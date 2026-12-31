import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
export default defineConfig({
  base: './',
  plugins: [react()],
  // The offline packer embeds one script for file:// use. Track the whole app
  // against a 600 kB budget instead of loading every lab as a separate chunk.
  build: { chunkSizeWarningLimit: 600 },
})
