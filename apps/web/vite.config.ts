import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'
import { fileURLToPath } from 'node:url'

const api = 'http://127.0.0.1:' + (process.env.PORT ?? '3001')

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    host: '127.0.0.1',
    strictPort: true,
    fs: {
      allow: ['.', '../../node_modules', '../../packages/profiles'].map(path => fileURLToPath(new URL(path, import.meta.url))),
      deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/private/**'],
    },
    proxy: { '/api': api, '/health': api },
  },
})
