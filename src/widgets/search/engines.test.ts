import { describe, expect, it } from 'vitest';
import { searchUrl } from './engines';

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
