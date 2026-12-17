import { Clock } from 'lucide';
import { describe, expect, it } from 'vitest';
import { LAYOUT_VERSION } from './migrations';
import { parseLayout, serializeLayout } from './storage';
import type { WidgetDefinition } from './types';

const fake = (id: string, sizes: WidgetDefinition['sizes'], settings: WidgetDefinition['settings'] = []) =>
  [id, { id, name: { de: id, en: id }, icon: Clock, sizes, defaults: {}, settings, mount() {} }] as const;
const known = new Map<string, WidgetDefinition>([
  fake('clock', ['sm', 'md', 'lg'], [{ key: 'hour12' as never, type: 'toggle', label: { de: '', en: '' } }]),
  fake('search', ['lg', 'md']),
]);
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

  it('skips sizes a widget does not offer', () => {
    const text = JSON.stringify({ items: [{ uid: 's', type: 'search', col: 0, row: 0, size: 'sm' }] });
    expect(parseLayout(text, known)?.items).toEqual([]);
  });

  it('cleans widget settings', () => {
    const text = JSON.stringify({ items: [{ ...clock, config: { hour12: 'yes', note: 'kept' } }] });
    expect(parseLayout(text, known)?.items[0].config).toEqual({ hour12: false, note: 'kept' });
  });

  it('saves in the current version', () => {
    const saved = JSON.parse(serializeLayout({ grid: { cols: 3, rows: 3 }, items: [] }));
    expect(saved.version).toBe(LAYOUT_VERSION);
  });

  it('rejects text that is JSON but not an object', () => {
    expect(parseLayout('[1, 2]', known)).toBeNull();
    expect(parseLayout('null', known)).toBeNull();
  });
});
