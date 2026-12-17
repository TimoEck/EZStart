import { readFileSync } from 'node:fs';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite';

/**
 * The headers for all paths (`/*`) from public/_headers, the file the host serves.
 * `vite preview`, which the browser tests use, sends the same headers, so the
 * tests see exactly what visitors get.
 */
function hostHeaders(): Record<string, string> {
  const headers: Record<string, string> = {};
  let inAllPaths = false;
  for (const line of readFileSync('public/_headers', 'utf8').split('\n')) {
    if (!line.trim() || line.trim().startsWith('#')) continue;
    if (!/^\s/.test(line)) {
      inAllPaths = line.trim() === '/*';
      continue;
    }
    const colon = line.indexOf(':');
    if (inAllPaths && colon > 0) headers[line.slice(0, colon).trim()] = line.slice(colon + 1).trim();
  }
  return headers;
}

// Relative paths so the build runs on any static host and as a browser extension.
export default defineConfig({
  base: './',
  plugins: [tailwindcss()],
  preview: { headers: hostHeaders() },
});
