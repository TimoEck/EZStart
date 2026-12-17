import { canPlace, DEFAULT_GRID, isGridSize, type GridSize, type Layout } from './layout';
import { SIZE_WIDTH } from './types';

const KEY = 'ezstart.layout.v1';

/** Layout for the first visit: clock, greeting and search stacked. */
const DEFAULT_LAYOUT: Layout = [
  { uid: 'start-clock', type: 'clock', col: 0, row: 0, size: 'lg', config: {} },
  { uid: 'start-greeting', type: 'greeting', col: 0, row: 1, size: 'lg', config: {} },
  { uid: 'start-search', type: 'search', col: 0, row: 2, size: 'lg', config: {} },
];

/** A layout with the grid it is laid out in. */
export interface SavedLayout {
  grid: GridSize;
  items: Layout;
}

/** The layout as text, as it is saved and exported. */
export function serializeLayout({ grid, items }: SavedLayout): string {
  return JSON.stringify({ app: 'ezstart', version: 1, grid, items }, null, 2);
}

/**
 * Reads a layout from text. Unknown widgets (e.g. deleted ones), duplicate and
 * broken entries are skipped. Files without a grid (from before it was
 * selectable) are 3×3. Returns null if the text is not a layout at all.
 */
export function parseLayout(text: string, knownTypes: Set<string>): SavedLayout | null {
  let data: { grid?: unknown; items?: unknown } | null;
  try {
    data = JSON.parse(text);
  } catch {
    return null;
  }
  const items = data?.items;
  if (!Array.isArray(items)) return null;
  const grid = isGridSize(data?.grid) ? { cols: data.grid.cols, rows: data.grid.rows } : DEFAULT_GRID;

  let layout: Layout = [];
  for (const p of items) {
    const valid =
      p && typeof p.uid === 'string' && knownTypes.has(p.type) && p.size in SIZE_WIDTH &&
      Number.isInteger(p.col) && Number.isInteger(p.row) &&
      (p.config === undefined || (typeof p.config === 'object' && p.config !== null)) &&
      !layout.some((q) => q.uid === p.uid);
    if (valid && canPlace(layout, p, undefined, grid)) {
      layout = [...layout, { uid: p.uid, type: p.type, col: p.col, row: p.row, size: p.size, config: p.config ?? {} }];
    }
  }
  return { grid, items: layout };
}

/** Loads the saved layout, or the starting layout on the first visit. */
export function loadLayout(knownTypes: Set<string>): SavedLayout {
  const raw = localStorage.getItem(KEY);
  if (raw === null) return { grid: DEFAULT_GRID, items: DEFAULT_LAYOUT.filter((p) => knownTypes.has(p.type)) };
  return parseLayout(raw, knownTypes) ?? { grid: DEFAULT_GRID, items: [] };
}

export function saveLayout(saved: SavedLayout): void {
  localStorage.setItem(KEY, serializeLayout(saved));
}
