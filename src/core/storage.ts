import { canPlace, type Layout } from './layout';
import { SIZE_WIDTH } from './types';

const KEY = 'ezstart.layout.v1';

/** Layout for the first visit: clock, greeting and search stacked. */
const DEFAULT_LAYOUT: Layout = [
  { uid: 'start-clock', type: 'clock', col: 0, row: 0, size: 'lg', config: {} },
  { uid: 'start-greeting', type: 'greeting', col: 0, row: 1, size: 'lg', config: {} },
  { uid: 'start-search', type: 'search', col: 0, row: 2, size: 'lg', config: {} },
];

/** The layout as text, as it is saved and exported. */
export function serializeLayout(layout: Layout): string {
  return JSON.stringify({ app: 'ezstart', version: 1, items: layout }, null, 2);
}

/**
 * Reads a layout from text. Unknown widgets (e.g. deleted ones), duplicate and
 * broken entries are skipped. Returns null if the text is not a layout at all.
 */
export function parseLayout(text: string, knownTypes: Set<string>): Layout | null {
  let items: unknown;
  try {
    items = JSON.parse(text)?.items;
  } catch {
    return null;
  }
  if (!Array.isArray(items)) return null;

  let layout: Layout = [];
  for (const p of items) {
    const valid =
      p && typeof p.uid === 'string' && knownTypes.has(p.type) && p.size in SIZE_WIDTH &&
      Number.isInteger(p.col) && Number.isInteger(p.row) &&
      (p.config === undefined || (typeof p.config === 'object' && p.config !== null)) &&
      !layout.some((q) => q.uid === p.uid);
    if (valid && canPlace(layout, p)) {
      layout = [...layout, { uid: p.uid, type: p.type, col: p.col, row: p.row, size: p.size, config: p.config ?? {} }];
    }
  }
  return layout;
}

/** Loads the saved layout, or the starting layout on the first visit. */
export function loadLayout(knownTypes: Set<string>): Layout {
  const raw = localStorage.getItem(KEY);
  if (raw === null) return DEFAULT_LAYOUT.filter((p) => knownTypes.has(p.type));
  return parseLayout(raw, knownTypes) ?? [];
}

export function saveLayout(layout: Layout): void {
  localStorage.setItem(KEY, serializeLayout(layout));
}
