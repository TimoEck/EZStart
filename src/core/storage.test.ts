import { describe, expect, it } from 'vitest';
import { parseLayout, serializeLayout } from './storage';

const known = new Set(['clock', 'search']);
const clock = { uid: 'a', type: 'clock', col: 0, row: 0, size: 'md', config: { hour12: true } } as const;

describe('parseLayout', () => {
  it('liest ein exportiertes Layout wieder ein', () => {
    expect(parseLayout(serializeLayout([clock]), known)).toEqual([clock]);
  });

  it('lehnt Text ab, der kein Layout ist', () => {
    expect(parseLayout('kein json', known)).toBeNull();
    expect(parseLayout('{"foo": 1}', known)).toBeNull();
  });

  it('lässt unbekannte, doppelte, überlappende und kaputte Einträge aus', () => {
    const text = JSON.stringify({
      items: [
        clock,
        { ...clock, col: 2 }, // doppelte uid
        { uid: 'b', type: 'wetter', col: 2, row: 0, size: 'sm' }, // unbekannt
        { uid: 'c', type: 'search', col: 1, row: 0, size: 'md' }, // überlappt
        { uid: 'd', type: 'search', col: 0, row: 1, size: 'xl' }, // kaputte Größe
        { uid: 'e', type: 'search', col: 0, row: 2, size: 'lg' },
      ],
    });
    expect(parseLayout(text, known)?.map((p) => p.uid)).toEqual(['a', 'e']);
  });
});
