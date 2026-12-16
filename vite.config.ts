import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite';

// Relative paths so the build runs on any static host and as a browser extension.
export default defineConfig({
  base: './',
  plugins: [tailwindcss()],
});
