import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

// https://vite.dev/config/
export default defineConfig({
  devtools: {
    // Remove this `apply` property to enable devtools for build as well
    apply: 'serve',
  },
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      // New versions are installed in the background and used from the next page load.
      registerType: 'autoUpdate',
      // A plain script tag. Unlike the plugin's virtual module, it never reloads the
      // page by itself, which could throw away a half-finished chart setup.
      injectRegister: 'script-defer',
      includeAssets: ['favicon.svg', 'apple-touch-icon.png'],
      workbox: {
        // woff2 is not in the default list, and the fonts must load offline.
        globPatterns: ['**/*.{js,css,html,woff2}'],
      },
      manifest: {
        id: '/',
        name: 'Crochet Tracker',
        short_name: 'Crochet',
        description: 'Follow crochet charts row by row',
        lang: 'en',
        start_url: '/',
        display: 'standalone',
        background_color: '#FBEFF5',
        theme_color: '#FBEFF5',
        icons: [
          { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: '/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
})
