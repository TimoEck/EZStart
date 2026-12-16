import { canPlace, type Layout } from './layout';
import { SIZE_WIDTH } from './types';

const KEY = 'ezstart.layout.v1';

/** Layout für den ersten Besuch: Uhr, Begrüßung und Suche untereinander. */
const DEFAULT_LAYOUT: Layout = [
  { uid: 'start-clock', type: 'clock', col: 0, row: 0, size: 'lg', config: {} },
  { uid: 'start-greeting', type: 'greeting', col: 0, row: 1, size: 'lg', config: {} },
  { uid: 'start-search', type: 'search', col: 0, row: 2, size: 'lg', config: {} },
];

/**
 * Lädt das gespeicherte Layout. Unbekannte Widgets (z. B. gelöschte) und
 * kaputte Einträge werden ausgelassen.
 */
export function loadLayout(knownTypes: Set<string>): Layout {
  let items: unknown;
  try {
    const raw = localStorage.getItem(KEY);
    if (raw === null) return DEFAULT_LAYOUT.filter((p) => knownTypes.has(p.type));
    items = JSON.parse(raw)?.items;
  } catch {
    return [];
  }
  if (!Array.isArray(items)) return [];

  let layout: Layout = [];
  for (const p of items) {
    const valid =
      p && typeof p.uid === 'string' && knownTypes.has(p.type) && p.size in SIZE_WIDTH &&
      Number.isInteger(p.col) && Number.isInteger(p.row);
    if (valid && canPlace(layout, p)) {
      layout = [...layout, { ...p, config: p.config ?? {} }];
    }
  }
  return layout;
}

export function saveLayout(layout: Layout): void {
  localStorage.setItem(KEY, JSON.stringify({ version: 1, items: layout }));
}
