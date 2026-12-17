import { describe, expect, it } from 'vitest';
import { parseLayout, serializeLayout } from './storage';

const known = new Set(['clock', 'search']);
const clock = { uid: 'a', type: 'clock', col: 0, row: 0, size: 'md', config: { hour12: true } } as const;

describe('parseLayout', () => {
  it('reads an exported layout back in, with its grid', () => {
    const saved = { grid: { cols: 4, rows: 3 }, items: [{ ...clock, col: 2 }] };
    expect(parseLayout(serializeLayout(saved), known)).toEqual(saved);
  });

  it('treats files without a valid grid as 3×3', () => {
    expect(parseLayout(JSON.stringify({ items: [clock] }), known)?.grid).toEqual({ cols: 3, rows: 3 });
    const odd = JSON.stringify({ grid: { cols: 9, rows: 9 }, items: [{ ...clock, col: 3 }] });
    expect(parseLayout(odd, known)).toEqual({ grid: { cols: 3, rows: 3 }, items: [] });
  });

  it('rejects text that is not a layout', () => {
    expect(parseLayout('kein json', known)).toBeNull();
    expect(parseLayout('{"foo": 1}', known)).toBeNull();
  });

  it('skips unknown, duplicate, overlapping and broken entries', () => {
    const text = JSON.stringify({
      items: [
        clock,
        { ...clock, col: 2 }, // duplicate uid
        { uid: 'b', type: 'weather', col: 2, row: 0, size: 'sm' }, // unknown
        { uid: 'c', type: 'search', col: 1, row: 0, size: 'md' }, // overlaps
        { uid: 'd', type: 'search', col: 0, row: 1, size: 'xl' }, // broken size
        { uid: 'e', type: 'search', col: 0, row: 2, size: 'lg' },
      ],
    });
    expect(parseLayout(text, known)?.items.map((p) => p.uid)).toEqual(['a', 'e']);
  });
});
