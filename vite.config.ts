import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite';

// Relative Pfade, damit der Build auf GitHub Pages und als Browser-Erweiterung läuft.
export default defineConfig({
  base: './',
  plugins: [tailwindcss()],
});
