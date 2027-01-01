import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { history } from './scripts/history.ts'
export default defineConfig({
  base: './',
  plugins: [react()],
  define: { __OSLAB_HISTORY__: JSON.stringify(history()) },
  server: {
    fs: {
      deny: [
        '.env',
        '.env.*',
        '*.{crt,pem}',
        '**/.git/**',
        '**/private/**',
        '**/.artifacts/**',
        '**/*.oslab.json',
        '**/*.extended.json',
      ],
    },
  },
  // The offline packer embeds one script for file:// use. Track the whole app
  // against a 600 kB budget instead of loading every lab as a separate chunk.
  build: { chunkSizeWarningLimit: 600 },
})
