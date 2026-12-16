/** Suchmaschinen: Name und Adresse, an die der Suchbegriff angehängt wird. */
export const ENGINES = {
  google: { name: 'Google', url: 'https://www.google.com/search?q=' },
  duckduckgo: { name: 'DuckDuckGo', url: 'https://duckduckgo.com/?q=' },
  bing: { name: 'Bing', url: 'https://www.bing.com/search?q=' },
} as const;

export type EngineId = keyof typeof ENGINES;

export function isEngine(id: string): id is EngineId {
  return id in ENGINES;
}

/** Adresse der Suche, oder null bei leerem Suchbegriff. Unbekannte Suchmaschinen fallen auf Google zurück. */
export function searchUrl(engine: string, query: string): string | null {
  const q = query.trim();
  if (!q) return null;
  return ENGINES[isEngine(engine) ? engine : 'google'].url + encodeURIComponent(q);
}
