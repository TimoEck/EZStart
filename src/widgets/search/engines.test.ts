import { describe, expect, it } from 'vitest';
import { searchUrl } from './engines';

describe('searchUrl', () => {
  it('codiert den Suchbegriff', () => {
    expect(searchUrl('duckduckgo', 'a&b #c+d')).toBe('https://duckduckgo.com/?q=a%26b%20%23c%2Bd');
  });

  it('ignoriert leere Suchbegriffe', () => {
    expect(searchUrl('google', '   ')).toBeNull();
  });

  it('fällt bei unbekannter Suchmaschine auf Google zurück', () => {
    expect(searchUrl('altavista', 'test')).toBe('https://www.google.com/search?q=test');
  });
});
