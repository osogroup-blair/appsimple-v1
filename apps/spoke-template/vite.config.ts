import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import path from 'path'

// https://vite.dev/config/
export default defineConfig({
  esbuild: {
    drop: ['console', 'debugger'],
  },
  optimizeDeps: { force: true },
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@/': path.resolve(__dirname, '../../packages/shared-features/src') + '/',
    },
  },
  server: {
    port: process.env.VITE_PORT ? parseInt(process.env.VITE_PORT) : 11404,
    strictPort: true, // Prevents silent port switching if occupied
    proxy: {
      '/bff': {
        target: `http://127.0.0.1:11406`,
        changeOrigin: true,
      },
      '/api': {
        target: `http://127.0.0.1:${process.env.PORT || 11400}`,
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api/, ''),
      },
      '/socket.io': {
        target: `http://127.0.0.1:${process.env.PORT || 11400}`,
        changeOrigin: true,
        ws: true,
      },
    },
  },
  build: {
    chunkSizeWarningLimit: 1000,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules')) {
            if (id.includes('react/') || id.includes('react-dom/') || id.includes('react-router')) return 'vendor-react';
            if (id.includes('lucide-react') || id.includes('framer-motion') || id.includes('@appsimple') || id.includes('@tanstack')) return 'vendor-ui';
            return 'vendor-core';
          }
        }
      }
    }
  }
})
