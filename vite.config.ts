import { defineConfig } from 'vite';

export default defineConfig({
  // Relative Pfade, damit das Build-Ergebnis auf GitHub Pages in einem Unterordner läuft.
  base: './',
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 2000,
  },
});
