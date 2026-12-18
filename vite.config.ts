import { defineConfig } from 'vitest/config';
import { loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';
import path from 'node:path';
import { hevyPage } from './api/_hevy.ts';

const fonts = (urlPattern: RegExp, cacheName: string) => ({
  urlPattern,
  handler: 'CacheFirst' as const,
  options: { cacheName, expiration: { maxEntries: 20, maxAgeSeconds: 60 * 60 * 24 * 365 }, cacheableResponse: { statuses: [0, 200] } },
});

/**
 * `npm run dev` has no Vercel functions, so the dev server answers /api/hevy/*
 * itself with the same code. It skips the owner check: the dev server only
 * listens on this machine.
 */
function hevyDevProxy(key: string | undefined): Plugin {
  return {
    name: 'hevy-dev-proxy',
    configureServer(server) {
      server.middlewares.use('/api/hevy', (req, res) => {
        const url = new URL(req.url ?? '/', 'http://localhost');
        void hevyPage(url.pathname.slice(1), Object.fromEntries(url.searchParams), key).then((result) => {
          res.statusCode = result.status;
          res.setHeader('Content-Type', 'application/json');
          res.setHeader('Cache-Control', result.cache ?? 'no-store');
          res.end(JSON.stringify(result.body));
        });
      });
    },
  };
}

export default defineConfig(({ mode }) => ({
  plugins: [
    react(),
    tailwindcss(),
    // '' loads every variable, not only VITE_*: the key stays in this process and is never exposed to the client.
    hevyDevProxy(loadEnv(mode, process.cwd(), '').HEVY_API_KEY),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg', 'icon-maskable.svg'],
      manifest: {
        name: 'Overload',
        short_name: 'Overload',
        description: 'Your strength, set by set.',
        theme_color: '#0E0E0D',
        background_color: '#0E0E0D',
        display: 'standalone',
        start_url: '/',
        scope: '/',
        lang: 'pt-PT',
        icons: [
          { src: 'icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' },
          { src: 'icon-maskable.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg}'],
        navigateFallback: '/index.html',
        navigateFallbackDenylist: [/^\/api\//],
        cleanupOutdatedCaches: true,
        // The typefaces come from Google Fonts: keep them once fetched so the app reads the same offline.
        runtimeCaching: [fonts(/^https:\/\/fonts\.googleapis\.com\//, 'font-css'), fonts(/^https:\/\/fonts\.gstatic\.com\//, 'font-files')],
      },
    }),
  ],
  resolve: { alias: { '@': path.resolve(import.meta.dirname, './src') } },
  test: { environment: 'node' },
}));
