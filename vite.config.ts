import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [
    react(),
    {
      // El CSP usa un nonce para autorizar solo los scripts de la app y bloquear
      // el badge que Netlify inyecta en el plan gratis. Vite reescribe las etiquetas
      // <script>, así que volvemos a colocar el nonce después de la transformación.
      name: 'coercio-csp-nonce',
      apply: 'build',
      transformIndexHtml: {
        order: 'post',
        handler(html: string) {
          return html.replace(/<script\b([^>]*)>/g, (tag, attrs: string) =>
            /\bnonce=/.test(attrs) ? tag : `<script${attrs} nonce="coercio-2026">`,
          )
        },
      },
    },
  ],
  build: {
    target: 'es2020',
    cssCodeSplit: true,
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks: {
          react: ['react', 'react-dom', 'react-router-dom'],
          supabase: ['@supabase/supabase-js'],
          motion: ['framer-motion'],
        },
      },
    },
  },
  server: { port: 5173 },
  preview: { port: 4173 },
})
