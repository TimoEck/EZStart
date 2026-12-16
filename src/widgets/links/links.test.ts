import { describe, expect, it } from 'vitest';
import { iconCandidates, linkName, parseUrl, toLinks } from './links';

describe('parseUrl', () => {
  it('adds https when the scheme is missing', () => {
    expect(parseUrl('github.com')?.href).toBe('https://github.com/');
    expect(parseUrl(' mail.google.com/mail ')?.href).toBe('https://mail.google.com/mail');
    expect(parseUrl('localhost:8080')?.href).toBe('https://localhost:8080/');
    expect(parseUrl('example.com:8080/a')?.href).toBe('https://example.com:8080/a');
  });

  it('keeps http and https', () => {
    expect(parseUrl('http://192.168.1.1')?.href).toBe('http://192.168.1.1/');
    expect(parseUrl('https://notion.so')?.href).toBe('https://notion.so/');
  });

  it('rejects other schemes and empty input', () => {
    expect(parseUrl('javascript:alert(1)')).toBeNull();
    expect(parseUrl('mailto:a@b.c')).toBeNull();
    expect(parseUrl('   ')).toBeNull();
    expect(parseUrl('https://')).toBeNull();
    expect(parseUrl('typo')).toBeNull();
    expect(parseUrl('http://nas')?.href).toBe('http://nas/');
  });
});

describe('links', () => {
  it('names a link after its host when the name is empty', () => {
    expect(linkName('', new URL('https://www.github.com/x'))).toBe('github.com');
    expect(linkName(' Mail ', new URL('https://mail.google.com'))).toBe('Mail');
  });

  it('skips entries without a valid address', () => {
    const links = toLinks([{ name: 'A', url: 'a.example' }, { name: 'B', url: '' }, { name: 'C', url: 'ftp://c' }]);
    expect(links.map((l) => l.name)).toEqual(['A']);
  });

  it('looks for the touch icon first, then the favicon', () => {
    expect(iconCandidates(new URL('https://github.com/settings'))).toEqual([
      'https://github.com/apple-touch-icon.png',
      'https://github.com/favicon.ico',
    ]);
    expect(iconCandidates(new URL('https://mail.google.com/mail'))).toContain('https://google.com/favicon.ico');
    expect(iconCandidates(new URL('http://192.168.1.1'))).toHaveLength(2);
  });
});
