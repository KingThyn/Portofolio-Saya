// @ts-check
import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';

// Situs dipublikasikan di https://kingthyn.github.io/Portofolio-Saya/
export default defineConfig({
  site: 'https://kingthyn.github.io',
  base: '/Portofolio-Saya',
  trailingSlash: 'ignore',
  vite: {
    plugins: [tailwindcss()],
    // Three.js (efek 3D) memang besar, tapi dimuat belakangan hanya di perangkat yang sanggup
    build: { chunkSizeWarningLimit: 600 },
  },
});
