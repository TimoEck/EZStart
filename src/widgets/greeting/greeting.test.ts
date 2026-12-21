import { describe, expect, it } from 'vitest';
import { LANGS } from '../../i18n';
import { limitName, MAX_NAME, partOfDay } from './greeting';
import widget from './index';

describe('limitName', () => {
  it('cuts the name at the limit', () => {
    expect(limitName('Maximilian Alexander von Hohenzollern')).toBe('Maximilian Alexander von');
    expect(limitName('Timo')).toBe('Timo');
  });

  it('keeps it on one line', () => {
    expect(limitName('Anna\nLena\t Schmidt')).toBe('Anna Lena Schmidt');
  });

  it("doesn't split an emoji at the limit", () => {
    const name = `${'a'.repeat(MAX_NAME - 1)}👋🏽`;
    expect(limitName(name)).toBe(`${'a'.repeat(MAX_NAME - 1)}👋`);
  });

  it('matches the settings field', () => {
    const setting = widget.settings?.find((s) => s.key === 'name');
    expect(setting && 'maxLength' in setting && setting.maxLength).toBe(MAX_NAME);
  });
});

describe('greeting', () => {
  it('picks the part of the day by the hour', () => {
    expect([5, 10].map(partOfDay)).toEqual(['morning', 'morning']);
    expect([11, 12, 17].map(partOfDay)).toEqual(['day', 'day', 'day']);
    expect([18, 21].map(partOfDay)).toEqual(['evening', 'evening']);
    expect([22, 0, 4].map(partOfDay)).toEqual(['night', 'night', 'night']);
  });

  it('has a greeting for every part of the day', () => {
    expect(widget.texts?.de.morning).toBe('Guten Morgen');
    expect(widget.texts?.en.day).toBe('Good afternoon');
    for (const lang of LANGS) {
      for (const part of ['morning', 'day', 'evening', 'night'] as const)
        expect(widget.texts?.[lang][part]).toBeTruthy();
    }
  });
});
