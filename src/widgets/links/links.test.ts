import { describe, expect, it } from 'vitest';
import { checkAddress, fixEntries, iconCandidates, linkLabel, parseUrl, toLinks } from './links';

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

describe('checkAddress', () => {
  it('explains entries that cannot become a link', () => {
    expect(checkAddress('', 'GitHub')?.en).toBe('Address missing');
    expect(checkAddress('youtube', '')?.en).toMatch(/Not a valid address/);
    expect(checkAddress('github.com', '')).toBeNull();
    expect(checkAddress('', '')).toBeNull();
    expect(checkAddress('', 'github.com')).toBeNull();
  });
});

describe('links', () => {
  it('labels a link after its host when the name is empty', () => {
    expect(linkLabel('', new URL('https://www.github.com/x'))).toBe('github.com');
    expect(linkLabel(' Mail ', new URL('https://mail.google.com'))).toBe('Mail');
  });

  it('shows no name when none was given', () => {
    const [link] = toLinks([{ name: '', url: 'github.com' }]);
    expect([link.name, link.label]).toEqual(['', 'github.com']);
  });

  it('skips entries without a valid address', () => {
    const links = toLinks([
      { name: 'A', url: 'a.example' },
      { name: 'B', url: '' },
      { name: 'C', url: 'ftp://c' },
    ]);
    expect(links.map((l) => l.name)).toEqual(['A']);
  });

  it('moves an address from the name field into the address field', () => {
    const entries = [
      { name: 'github.com', url: '' },
      { name: 'Mail', url: 'mail.google.com' },
    ];
    expect(fixEntries(entries)).toEqual([{ name: '', url: 'github.com' }, entries[1]]);
    const fine = [
      { name: 'Mail', url: 'mail.google.com' },
      { name: 'Kaputt', url: '' },
    ];
    expect(fixEntries(fine)).toBe(fine);
  });

  it('uses an address typed into the name field', () => {
    const links = toLinks([{ name: 'github.com', url: '' }]);
    expect(links.map((l) => [l.name, l.label, l.url.href])).toEqual([['', 'github.com', 'https://github.com/']]);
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

describe('Quick Links upgrade', () => {
  it('moves addresses from the name field when a layout is loaded', async () => {
    const { cleanConfig } = await import('../../core/config');
    const { default: widget } = await import('./index');
    const config = { links: [{ name: 'github.com', url: '' }, null, { name: 'Wiki', url: 'wikipedia.org' }] };
    expect(cleanConfig(widget as never, config)).toEqual({
      links: [
        { url: 'github.com', name: '' },
        { url: 'wikipedia.org', name: 'Wiki' },
      ],
    });
  });
});
