import { cleanConfig } from './config';
import { canPlace, DEFAULT_GRID, type GridSize, isGridSize, type Layout } from './layout';
import { LAYOUT_VERSION, migrate } from './migrations';
import { SIZE_WIDTH, type WidgetDefinition } from './types';

/** The widgets that can appear in a layout, by ID. */
export type Widgets = ReadonlyMap<string, WidgetDefinition>;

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
  return JSON.stringify({ app: 'ezstart', version: LAYOUT_VERSION, grid, items }, null, 2);
}

/**
 * Reads a layout from text and brings it up to date (see migrations.ts).
 * Unknown widgets (e.g. deleted ones), sizes a widget doesn't offer, duplicate
 * and broken entries are skipped; widget settings are cleaned (see config.ts).
 * Returns null if the text is not a layout at all.
 */
export function parseLayout(text: string, widgets: Widgets): SavedLayout | null {
  let data: Record<string, unknown>;
  try {
    const parsed: unknown = JSON.parse(text);
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return null;
    data = migrate(parsed as Record<string, unknown>);
  } catch {
    return null;
  }
  const items = data.items;
  if (!Array.isArray(items)) return null;
  const grid = isGridSize(data.grid) ? { cols: data.grid.cols, rows: data.grid.rows } : DEFAULT_GRID;

  let layout: Layout = [];
  for (const p of items) {
    const widget = p && widgets.get(p.type);
    const valid =
      widget &&
      typeof p.uid === 'string' &&
      p.size in SIZE_WIDTH &&
      widget.sizes.includes(p.size) &&
      Number.isInteger(p.col) &&
      Number.isInteger(p.row) &&
      (p.config === undefined || (typeof p.config === 'object' && p.config !== null && !Array.isArray(p.config))) &&
      !layout.some((q) => q.uid === p.uid);
    if (valid && canPlace(layout, p, undefined, grid)) {
      const config = cleanConfig(widget, p.config ?? {});
      layout = [...layout, { uid: p.uid, type: p.type, col: p.col, row: p.row, size: p.size, config }];
    }
  }
  return { grid, items: layout };
}

/**
 * Loads the saved layout, or the starting layout on the first visit. If loading
 * brought it up to date, the updated layout is saved right away.
 */
export function loadLayout(widgets: Widgets): SavedLayout {
  const raw = localStorage.getItem(KEY);
  if (raw === null) return { grid: DEFAULT_GRID, items: DEFAULT_LAYOUT.filter((p) => widgets.has(p.type)) };
  const saved = parseLayout(raw, widgets) ?? { grid: DEFAULT_GRID, items: [] };
  if (serializeLayout(saved) !== raw) saveLayout(saved);
  return saved;
}

export function saveLayout(saved: SavedLayout): void {
  localStorage.setItem(KEY, serializeLayout(saved));
}
