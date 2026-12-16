import { describe, expect, it } from 'vitest';
import { normalizeSetting, type AnySetting } from './settings';

const L = { de: 'A', en: 'A' };

describe('normalizeSetting', () => {
  it('turns toggles into true or false', () => {
    const setting: AnySetting = { key: 'a', label: L, type: 'toggle' };
    expect(normalizeSetting(setting, true)).toBe(true);
    expect(normalizeSetting(setting, 'ja')).toBe(false);
  });

  it('accepts only known select values', () => {
    const setting: AnySetting = { key: 'a', label: L, type: 'select', options: [{ value: 'x', label: L }] };
    expect(normalizeSetting(setting, 'x')).toBe('x');
    expect(normalizeSetting(setting, 'y')).toBeUndefined();
  });

  it('trims and limits text', () => {
    const setting: AnySetting = { key: 'a', label: L, type: 'text', maxLength: 5 };
    expect(normalizeSetting(setting, '  Timo Eck  ')).toBe('Timo');
    expect(normalizeSetting({ key: 'a', label: L, type: 'text' }, '  Timo  ')).toBe('Timo');
    expect(normalizeSetting(setting, 42)).toBeUndefined();
  });
});
