import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

// BASE must match the GitHub repo name, e.g. /apex-warriors-app/
const base = process.env.BASE_PATH || '/ApexWarriors-app/';

export default defineConfig({
  base,
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['apex-logo.png', 'apple-touch-icon.png'],
      manifest: {
        name: 'Apex Warriors 30451 — BioBuzz Companion',
        short_name: 'Apex 30451',
        description: 'FTC Team 30451 scouting, match, pit and practice-log companion. Works offline.',
        theme_color: '#110E0D',
        background_color: '#0f172a',
        display: 'standalone',
        start_url: base,
        scope: base,
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }
        ]
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,png,svg,ico,webmanifest}'],
        maximumFileSizeToCacheInBytes: 4 * 1024 * 1024
      }
    })
  ]
});
