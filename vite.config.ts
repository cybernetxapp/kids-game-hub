/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { fileURLToPath, URL } from 'node:url';
import { readFileSync } from 'node:fs';

const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')) as { version: string };

// Relative base so the built app works from any sub-path (e.g. GitHub Pages project sites).
export default defineConfig(({ command, mode }) => ({
  base: './',
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version),
  },
  resolve: {
    alias: [
      { find: '@game-sdk', replacement: fileURLToPath(new URL('./src/game-system/sdk/index.ts', import.meta.url)) },
      // The starter template is listed in dev only; production builds get an empty list.
      ...(command === 'build' && mode !== 'test'
        ? [{ find: /^\.\/devGames$/, replacement: fileURLToPath(new URL('./src/game-system/devGames.prod.ts', import.meta.url)) }]
        : []),
    ],
  },
  plugins: [
    react(),
    VitePWA({
      // 'prompt' so an update never reloads the app in the middle of a game.
      // Parents can apply updates from the Grown-ups area.
      registerType: 'prompt',
      injectRegister: false,
      includeAssets: ['favicon.svg', 'apple-touch-icon.png', 'splash/*.png'],
      manifest: {
        id: './',
        name: 'Kids Game Hub',
        short_name: 'Game Hub',
        description: 'A safe, offline game library for kids.',
        lang: 'en',
        start_url: './',
        scope: './',
        display: 'standalone',
        orientation: 'any',
        background_color: '#FFF6E9',
        theme_color: '#6C4DF6',
        categories: ['games', 'kids', 'education'],
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // Precache everything the build produces, including every game's lazy chunk and artwork,
        // so all installed games keep working with no connection.
        globPatterns: ['**/*.{js,css,html,svg,png,jpg,jpeg,webp,gif,woff2,mp3,ogg,wav,m4a,json}'],
        // The video list changes between releases; the app fetches it fresh (and keeps its own copy).
        globIgnores: ['videos.json'],
        maximumFileSizeToCacheInBytes: 15 * 1024 * 1024,
        navigateFallback: 'index.html',
        cleanupOutdatedCaches: true,
      },
    }),
  ],
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test/setup.ts'],
    css: false,
  },
}));
