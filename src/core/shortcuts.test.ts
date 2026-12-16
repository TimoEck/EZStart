import { describe, expect, it } from 'vitest';
import { shortcutFor } from './shortcuts';

const key = (k: string, mods: Partial<{ ctrlKey: boolean; metaKey: boolean; altKey: boolean }> = {}) => ({
  key: k,
  ctrlKey: false,
  metaKey: false,
  altKey: false,
  ...mods,
});

describe('keyboard shortcuts', () => {
  it('recognizes the shortcuts', () => {
    expect(shortcutFor(key('/'), false)).toBe('search');
    expect(shortcutFor(key('e'), false)).toBe('edit');
    expect(shortcutFor(key('E'), false)).toBe('edit');
    expect(shortcutFor(key('?'), false)).toBe('help');
    expect(shortcutFor(key('x'), false)).toBeNull();
  });

  it('does nothing while typing', () => {
    expect(shortcutFor(key('/'), true)).toBeNull();
    expect(shortcutFor(key('e'), true)).toBeNull();
  });

  it('leaves browser shortcuts with Ctrl, Cmd and Alt alone', () => {
    expect(shortcutFor(key('e', { metaKey: true }), false)).toBeNull();
    expect(shortcutFor(key('e', { ctrlKey: true }), false)).toBeNull();
    expect(shortcutFor(key('/', { altKey: true }), false)).toBeNull();
  });
});
