import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

const base = process.env.GITHUB_ACTIONS ? '/gym-book/' : '/';

export default defineConfig({
  base,
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: [
        'favicon.svg',
        'icons/apple-touch-icon.png',
        'icons/icon-192.png',
        'icons/icon-512.png',
      ],
      manifest: {
        name: 'GymBook 重訓手冊',
        short_name: 'GymBook',
        description:
          '個人科學化重訓動作百科、最佳組數與課表建議、健身房即時紀錄 PWA',
        theme_color: '#0B0D10',
        background_color: '#0B0D10',
        display: 'standalone',
        orientation: 'portrait-primary',
        start_url: base,
        scope: base,
        icons: [
          {
            src: 'icons/icon-192.png',
            sizes: '192x192',
            type: 'image/png',
          },
          {
            src: 'icons/icon-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any maskable',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,svg,woff2}'],
        runtimeCaching: [
          {
            urlPattern:
              /^https:\/\/raw\.githubusercontent\.com\/yuhonas\/free-exercise-db\/main\/exercises\/.*/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'exercise-photos',
              expiration: {
                maxEntries: 400,
                maxAgeSeconds: 60 * 60 * 24 * 30,
              },
              cacheableResponse: {
                statuses: [0, 200],
              },
            },
          },
          {
            urlPattern:
              /^https:\/\/(cdn\.jsdelivr\.net\/npm\/tesseract\.js.*|tessdata\.projectnaptha\.com\/.*)/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'tesseract-ocr-assets',
              expiration: {
                maxEntries: 30,
                maxAgeSeconds: 60 * 60 * 24 * 90,
              },
              cacheableResponse: {
                statuses: [0, 200],
              },
            },
          },
        ],
      },
    }),
  ],
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            {
              name: 'vendor-react',
              test: /node_modules[\\/]react/,
              priority: 30,
            },
            {
              name: 'vendor-dexie',
              test: /node_modules[\\/]dexie/,
              priority: 25,
            },
            {
              name: 'vendor-icons',
              test: /node_modules[\\/]lucide-react/,
              priority: 20,
            },
            {
              name: 'vendor-ocr',
              test: /node_modules[\\/]tesseract\.js/,
              priority: 19,
            },
            {
              name: 'exercises-en',
              test: /src[\\/]data[\\/]exercisesEn[\\/]/,
              priority: 18,
            },
            {
              name: 'exercises-data',
              test: /src[\\/]data[\\/]exercises[\\/]/,
              priority: 15,
            },
          ],
        },
      },
    },
  },
});
