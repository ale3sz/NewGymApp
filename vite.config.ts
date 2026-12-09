/// <reference types="vitest/config" />
import { defineConfig, Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import fs from 'node:fs';
import path from 'node:path';

/**
 * Inyecta automáticamente todos los archivos compilados de dist/assets/
 * en dist/sw.js para garantizar funcionamiento 100% offline desde la primera apertura.
 */
function injectSwPrecachePlugin(): Plugin {
  return {
    name: 'inject-sw-precache',
    closeBundle() {
      const distDir = path.resolve(__dirname, 'dist');
      const swPath = path.join(distDir, 'sw.js');
      const assetsDir = path.join(distDir, 'assets');
      if (!fs.existsSync(swPath) || !fs.existsSync(assetsDir)) return;

      const assetFiles = fs
        .readdirSync(assetsDir)
        .filter((f) => /\.(js|css|svg|jpg|jpeg|png|webp|woff2?)$/i.test(f))
        .map((f) => `./assets/${f}`);

      const swContent = fs.readFileSync(swPath, 'utf8');
      const baseUrls = [
        './',
        './index.html',
        './manifest.json',
        './favicon.svg',
        './brand/logo.jpg',
        './brand/logo.svg',
        './brand/ai-coach.jpg',
        './brand/push.jpg',
        './brand/pull.jpg',
        './brand/legs.jpg',
        ...assetFiles,
      ];

      const updated = swContent.replace(
        /const PRECACHE_URLS = \[[\s\S]*?\];/,
        `const PRECACHE_URLS = ${JSON.stringify(baseUrls, null, 2)};`
      );
      fs.writeFileSync(swPath, updated, 'utf8');
      console.log(`[PWA Offline] Precaché inyectado en dist/sw.js (${baseUrls.length} recursos)`);
    },
  };
}

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react(), injectSwPrecachePlugin()],
  base: './',
  server: {
    port: 5173,
    host: true
  },
  build: {
    chunkSizeWarningLimit: 600,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/lucide-react')) {
            return 'lucide';
          }
          if (id.includes('node_modules/react') || id.includes('node_modules/react-dom')) {
            return 'vendor';
          }
          if (id.includes('src/data/exerciseCatalog')) {
            return 'exercise-catalog';
          }
          if (id.includes('src/engine/aiRoutineGenerator')) {
            return 'routine-ai-engine';
          }
        }
      }
    }
  },
  test: {
    globals: true,
    environment: 'node',
    include: ['src/**/*.test.ts', 'src/**/*.spec.ts']
  }
});
