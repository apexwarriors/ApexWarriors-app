import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

// The web address folder. GitHub builds with BASE_PATH = /<repo name>/ automatically.
const base = process.env.BASE_PATH || '/ApexWarriors-app/';

// Every build gets a version stamp, e.g. "2026-12-06 14:05". The app shows it in the header
// and compares it with version.json on the server to know when a newer version exists.
// Michigan time, so the stamp matches the clock on the wall (the build computer may use UTC).
const parts = Object.fromEntries(new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/Detroit', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
}).formatToParts(new Date()).map((p) => [p.type, p.value]));
const BUILD = process.env.BUILD_STAMP || `${parts.year}-${parts.month}-${parts.day} ${parts.hour}:${parts.minute}`;

// Writes dist/version.json so open apps can check "is there something newer?"
const versionFile = () => ({
  name: 'version-file',
  generateBundle() {
    this.emitFile({ type: 'asset', fileName: 'version.json', source: JSON.stringify({ build: BUILD }) });
  }
});

// TEST ONLY: FAKE_FIRESTORE=1 swaps Firebase for the stand-in in test/ (used by automated sync tests)
const fake = process.env.FAKE_FIRESTORE === '1';

export default defineConfig({
  base,
  resolve: fake ? { alias: { 'firebase/firestore': '/test/fakeFirestore.js', 'firebase/app': '/test/fakeApp.js' } } : {},
  define: { __BUILD__: JSON.stringify(BUILD) },
  plugins: [
    react(),
    tailwindcss(),
    versionFile(),
    VitePWA({
      registerType: 'prompt',          // never reload by itself (it would wipe a half-filled scouting form); the user taps 'Update now'
      injectRegister: false,          // we register it ourselves in src/lib/updates.js
      includeAssets: ['apex-logo.png', 'apple-touch-icon.png'],
      manifest: {
        name: 'Apex Warriors 30451',
        short_name: 'Apex 30451',
        description: 'FTC Team 30451 scouting, schedule, auton plays, pit and robot data. Works offline.',
        theme_color: '#1E2328',
        background_color: '#EEF0EF',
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
        // THE UPDATE RULE (see docs/HOW_OUR_APP_WORKS.md):
        //  - The page itself (index.html) is NOT served from the saved copy first.
        //    It is fetched from the internet first (newest version); only if there is no signal
        //    (or it takes > 4 s) the saved copy is used.
        //  - Code, styles, pictures and fonts have unique names per version, so saving them is safe.
        globPatterns: ['**/*.{js,css,png,svg,woff,woff2,webmanifest,pdf,html}'],  // pdf = Learn tab notes (offline); html = Calibration Lab
        globIgnores: ['**/data/*.json', '**/index.html'],   // index.html must come from the network first (see note above)
        navigateFallback: null,
        skipWaiting: true,
        clientsClaim: true,
        cleanupOutdatedCaches: true,
        maximumFileSizeToCacheInBytes: 6 * 1024 * 1024,
        runtimeCaching: [
          {
            urlPattern: ({ request }) => request.mode === 'navigate',
            handler: 'NetworkFirst',
            options: { cacheName: 'pages', networkTimeoutSeconds: 4 }
          },
          {
            urlPattern: ({ url }) => url.pathname.endsWith('/version.json'),
            handler: 'NetworkOnly'
          },
          {
            urlPattern: ({ url }) => url.pathname.includes('/data/'),
            handler: 'NetworkFirst',
            options: { cacheName: 'robot-data', networkTimeoutSeconds: 6 }
          },
          {
            urlPattern: ({ request }) => ['script', 'style', 'image', 'font'].includes(request.destination),
            handler: 'CacheFirst',
            options: { cacheName: 'assets', expiration: { maxEntries: 200 } }
          }
        ]
      }
    })
  ]
});
