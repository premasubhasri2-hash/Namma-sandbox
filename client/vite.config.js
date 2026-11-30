import { fileURLToPath, URL } from 'node:url'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      // lets us write  import x from '@/components/...'  instead of ../../..
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  server: {
    port: 5173,
    // The browser talks to the Vite server, which forwards these paths to our
    // Express backend. This avoids CORS problems in development. 127.0.0.1 is
    // used on purpose: it avoids the localhost/IPv6 mix-up we hit earlier.
    proxy: {
      '/api': 'http://127.0.0.1:5000',
      '/uploads': 'http://127.0.0.1:5000',
    },
  },
})
