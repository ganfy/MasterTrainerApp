import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

// En GitHub Pages la app vive en /MasterTrainerApp/. Para otra ruta: BASE_PATH=/ npm run build
const base = process.env.BASE_PATH ?? '/MasterTrainerApp/';

export default defineConfig({
  base,
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      manifest: {
        name: 'Master Trainer',
        short_name: 'Master Trainer',
        description: 'Registro de entrenamiento, prehab y fisio basado en reglas.',
        lang: 'es',
        start_url: base,
        scope: base,
        display: 'standalone',
        background_color: '#141114',
        theme_color: '#141114',
        icons: [
          { src: 'icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,json,woff2,webp}'],
        // Animaciones de la biblioteca externa: se guardan al verlas, para tenerlas sin conexión.
        runtimeCaching: [{
          urlPattern: /^https:\/\/raw\.githubusercontent\.com\/hasaneyldrm\/exercises-dataset\//,
          handler: 'CacheFirst',
          options: { cacheName: 'biblioteca-ejercicios', expiration: { maxEntries: 200, maxAgeSeconds: 60 * 60 * 24 * 180 }, cacheableResponse: { statuses: [0, 200] } },
        }],
      },
    }),
  ],
  test: { environment: 'node', include: ['src/**/*.test.{ts,tsx}'] },
});
