import { describe, expect, it } from 'vitest';
import { shortcutFor } from './shortcuts';

const key = (k: string, mods: Partial<{ ctrlKey: boolean; metaKey: boolean; altKey: boolean }> = {}) => ({
  key: k,
  ctrlKey: false,
  metaKey: false,
  altKey: false,
  ...mods,
});

describe('Tastaturkürzel', () => {
  it('erkennt die Kürzel', () => {
    expect(shortcutFor(key('/'), false)).toBe('search');
    expect(shortcutFor(key('e'), false)).toBe('edit');
    expect(shortcutFor(key('E'), false)).toBe('edit');
    expect(shortcutFor(key('?'), false)).toBe('help');
    expect(shortcutFor(key('x'), false)).toBeNull();
  });

  it('greift nicht beim Tippen', () => {
    expect(shortcutFor(key('/'), true)).toBeNull();
    expect(shortcutFor(key('e'), true)).toBeNull();
  });

  it('lässt Browser-Kürzel mit Strg, Cmd und Alt in Ruhe', () => {
    expect(shortcutFor(key('e', { metaKey: true }), false)).toBeNull();
    expect(shortcutFor(key('e', { ctrlKey: true }), false)).toBeNull();
    expect(shortcutFor(key('/', { altKey: true }), false)).toBeNull();
  });
});
