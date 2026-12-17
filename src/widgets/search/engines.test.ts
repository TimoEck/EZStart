import { describe, expect, it } from 'vitest';
import { ENGINES, searchUrl } from './engines';

describe('ENGINES', () => {
  it('each has an HTTPS search URL, a brand color and a logo path or an initial', () => {
    for (const { url, color, logo } of Object.values(ENGINES)) {
      expect(url).toMatch(/^https:\/\/[^/]+\/.*=$/);
      expect(color).toMatch(/^#[0-9A-F]{6}$/);
      if (logo !== null) expect(logo).toMatch(/^M[\d.\s,a-zA-Z-]+$/);
    }
  });
});

describe('searchUrl', () => {
  it('encodes the query', () => {
    expect(searchUrl('duckduckgo', 'a&b #c+d')).toBe('https://duckduckgo.com/?q=a%26b%20%23c%2Bd');
  });

  it('ignores empty queries', () => {
    expect(searchUrl('google', '   ')).toBeNull();
  });

  it('falls back to Google for an unknown engine', () => {
    expect(searchUrl('altavista', 'test')).toBe('https://www.google.com/search?q=test');
  });
});
