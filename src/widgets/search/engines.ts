/** Search engines: name and the URL the query is appended to. */
export const ENGINES = {
  google: { name: 'Google', url: 'https://www.google.com/search?q=' },
  duckduckgo: { name: 'DuckDuckGo', url: 'https://duckduckgo.com/?q=' },
  bing: { name: 'Bing', url: 'https://www.bing.com/search?q=' },
} as const;

export type EngineId = keyof typeof ENGINES;

export function isEngine(id: string): id is EngineId {
  return id in ENGINES;
}

/** Search URL, or null for an empty query. Unknown engines fall back to Google. */
export function searchUrl(engine: string, query: string): string | null {
  const q = query.trim();
  if (!q) return null;
  return ENGINES[isEngine(engine) ? engine : 'google'].url + encodeURIComponent(q);
}
