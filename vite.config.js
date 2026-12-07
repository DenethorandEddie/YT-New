import { defineConfig } from 'vite';
import { resolve } from 'node:path';

export default defineConfig({
  base: './',
  build: {
    chunkSizeWarningLimit: 2000,
    rollupOptions: { input: { museum: resolve(import.meta.dirname, 'index.html'), short: resolve(import.meta.dirname, 'short.html'), works: resolve(import.meta.dirname, 'works.html') } },
  },
});
