import { describe, expect, it } from 'vitest';
import { greetingFor } from './greeting';

describe('greetingFor', () => {
  it('grüßt nach Tageszeit', () => {
    expect(greetingFor(5)).toBe('Guten Morgen');
    expect(greetingFor(10)).toBe('Guten Morgen');
    expect(greetingFor(11)).toBe('Guten Tag');
    expect(greetingFor(12)).toBe('Guten Tag');
    expect(greetingFor(18)).toBe('Guten Abend');
    expect(greetingFor(22)).toBe('Gute Nacht');
    expect(greetingFor(0)).toBe('Gute Nacht');
    expect(greetingFor(4)).toBe('Gute Nacht');
  });

  it('grüßt auf Englisch', () => {
    expect(greetingFor(8, 'en')).toBe('Good morning');
    expect(greetingFor(14, 'en')).toBe('Good afternoon');
    expect(greetingFor(20, 'en')).toBe('Good evening');
    expect(greetingFor(2, 'en')).toBe('Good night');
  });
});
