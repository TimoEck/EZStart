import { SIZE_WIDTH, type Size } from './types';

/** Columns and rows of the grid. */
export interface GridSize {
  cols: number;
  rows: number;
}

/** The sizes to choose from: a small, fixed set so the page stays orderly. */
export const GRID_SIZES: readonly GridSize[] = [
  { cols: 3, rows: 3 },
  { cols: 4, rows: 3 },
  { cols: 3, rows: 4 },
  { cols: 4, rows: 4 },
];
export const DEFAULT_GRID: GridSize = GRID_SIZES[0];

export function isGridSize(value: unknown): value is GridSize {
  const v = value as GridSize | null;
  return !!v && GRID_SIZES.some((g) => g.cols === v.cols && g.rows === v.rows);
}

// The current grid; the functions below work in it unless given another one.
let grid: GridSize = DEFAULT_GRID;
export const gridSize = () => grid;
export function setGridSize(size: GridSize) {
  grid = size;
}

/** A widget on the grid. `col`/`row` is its leftmost cell (0-based). */
export interface Placement {
  uid: string;
  type: string;
  col: number;
  row: number;
  size: Size;
  config: Record<string, unknown>;
}

export type Layout = Placement[];

export interface Spot {
  col: number;
  row: number;
  size: Size;
}

/** All cells a widget takes up at this spot. */
export function cellsOf({ col, row, size }: Spot): Array<[number, number]> {
  return Array.from({ length: SIZE_WIDTH[size] }, (_, i) => [col + i, row] as [number, number]);
}

/** Does a widget fit here? `ignoreUid` skips the widget that is being moved. */
export function canPlace(layout: Layout, spot: Spot, ignoreUid?: string, area: GridSize = grid): boolean {
  const wanted = cellsOf(spot);
  const inside = wanted.every(([c, r]) => c >= 0 && c < area.cols && r >= 0 && r < area.rows);
  if (!inside) return false;
  const taken = new Set(
    layout.filter((p) => p.uid !== ignoreUid).flatMap((p) => cellsOf(p).map(([c, r]) => `${c},${r}`)),
  );
  return wanted.every(([c, r]) => !taken.has(`${c},${r}`));
}

/**
 * Makes room in the row of `spot`: other widgets in that row move aside as
 * little as possible. Returns the new columns of the moved widgets, or null
 * if the row doesn't have enough room.
 * `ignoreUid` is the widget that is itself being moved.
 */
export function makeRoom(layout: Layout, spot: Spot, ignoreUid?: string): Map<string, number> | null {
  const width = SIZE_WIDTH[spot.size];
  if (spot.row < 0 || spot.row >= grid.rows || spot.col < 0 || spot.col + width > grid.cols) return null;

  const others = layout.filter((p) => p.uid !== ignoreUid && p.row === spot.row);
  const occupied = new Set(cellsOf(spot).map(([c]) => c));
  let best: { cols: number[]; cost: number } | null = null;

  // At most two other widgets in a row: try every arrangement.
  function search(i: number, used: Set<number>, cols: number[], cost: number) {
    if (best && cost >= best.cost) return;
    if (i === others.length) {
      best = { cols: [...cols], cost };
      return;
    }
    const w = SIZE_WIDTH[others[i].size];
    for (let col = 0; col + w <= grid.cols; col++) {
      const cells = Array.from({ length: w }, (_, k) => col + k);
      if (cells.some((c) => used.has(c))) continue;
      cells.forEach((c) => used.add(c));
      search(i + 1, used, [...cols, col], cost + Math.abs(col - others[i].col));
      cells.forEach((c) => used.delete(c));
    }
  }
  search(0, occupied, [], 0);

  if (!best) return null;
  const found: { cols: number[] } = best;
  return new Map(others.map((p, i) => [p.uid, found.cols[i]]));
}

/** Applies the columns from `makeRoom` to the layout. */
function applyRoom(layout: Layout, room: Map<string, number>): Layout {
  return layout.map((p) => (room.has(p.uid) ? { ...p, col: room.get(p.uid)! } : p));
}

/** First free spot (row by row, from the left) for this size, otherwise null. */
export function findFreeSpot(layout: Layout, size: Size, area: GridSize = grid): Spot | null {
  for (let row = 0; row < area.rows; row++) {
    for (let col = 0; col < area.cols; col++) {
      if (canPlace(layout, { col, row, size }, undefined, area)) return { col, row, size };
    }
  }
  return null;
}

/** Adds a widget; other widgets in the row move aside for it. */
export function addWidget(layout: Layout, placement: Placement): Layout {
  const room = makeRoom(layout, placement);
  if (!room) return layout;
  return [...applyRoom(layout, room), placement];
}

/**
 * Moves a widget; other widgets in the target row move aside for it. If the row
 * has no room for that, the widgets in the way swap into the moved widget's old place.
 */
export function moveWidget(layout: Layout, uid: string, col: number, row: number): Layout {
  const item = layout.find((p) => p.uid === uid);
  if (!item || (item.col === col && item.row === row)) return layout;
  const room = makeRoom(layout, { col, row, size: item.size }, uid);
  if (!room) return swapInto(layout, item, col, row) ?? layout;
  return applyRoom(layout, room).map((p) => (p.uid === uid ? { ...p, col, row } : p));
}

/**
 * The widgets that `item` would cover at its target go, side by side, to where
 * `item` was (moved left if they'd overhang the edge). Null if they don't fit there.
 */
function swapInto(layout: Layout, item: Placement, col: number, row: number): Layout | null {
  const spot = { col, row, size: item.size };
  const target = new Set(cellsOf(spot).map(([c]) => c));
  const inWay = layout
    .filter((p) => p.uid !== item.uid && p.row === row && cellsOf(p).some(([c]) => target.has(c)))
    .sort((a, b) => a.col - b.col);
  if (!inWay.length) return null;
  const placed = layout.filter((p) => p !== item && !inWay.includes(p));
  if (!canPlace(placed, spot)) return null;
  placed.push({ ...item, col, row });

  const width = inWay.reduce((sum, p) => sum + SIZE_WIDTH[p.size], 0);
  let next = Math.min(item.col, grid.cols - width);
  for (const p of inWay) {
    const to = { col: next, row: item.row, size: p.size };
    if (!canPlace(placed, to)) return null;
    placed.push({ ...p, col: next, row: item.row });
    next += SIZE_WIDTH[p.size];
  }
  // In the original order.
  const byUid = new Map(placed.map((p) => [p.uid, p]));
  return layout.map((p) => byUid.get(p.uid)!);
}

/**
 * Resizes a widget within its row. It stays in place if possible; other
 * widgets in the row move aside, and only if it doesn't fit to the right does
 * it move left itself. If it doesn't fit at all, the layout stays unchanged.
 */
export function resizeWidget(layout: Layout, uid: string, size: Size): Layout {
  const item = layout.find((p) => p.uid === uid);
  if (!item || item.size === size) return layout;
  for (let col = Math.min(item.col, grid.cols - SIZE_WIDTH[size]); col >= 0; col--) {
    const room = makeRoom(layout, { col, row: item.row, size }, uid);
    if (room) return applyRoom(layout, room).map((p) => (p.uid === uid ? { ...p, col, size } : p));
  }
  return layout;
}

/**
 * Fits the layout into another grid size. Widgets that still fit stay where they
 * are; the others move left within their row, else to the first free spot. Those
 * with no room left are dropped and counted.
 */
export function fitLayout(layout: Layout, area: GridSize): { layout: Layout; moved: number; dropped: number } {
  const kept: Layout = [];
  const later: Placement[] = [];
  // Top left first, so widgets keep their order as far as possible.
  for (const p of [...layout].sort((a, b) => a.row - b.row || a.col - b.col)) {
    (canPlace(kept, p, undefined, area) ? kept : later).push(p);
  }
  let dropped = 0;
  for (const p of later) {
    let spot: Spot | null = null;
    if (p.row < area.rows) {
      for (let col = Math.min(p.col, area.cols - SIZE_WIDTH[p.size]); col >= 0 && !spot; col--) {
        if (canPlace(kept, { col, row: p.row, size: p.size }, undefined, area))
          spot = { col, row: p.row, size: p.size };
      }
    }
    spot ??= findFreeSpot(kept, p.size, area);
    if (spot) kept.push({ ...p, col: spot.col, row: spot.row });
    else dropped++;
  }
  // Back in the original order.
  const byUid = new Map(kept.map((p) => [p.uid, p]));
  return {
    layout: layout.flatMap((p) => byUid.get(p.uid) ?? []),
    moved: later.length - dropped,
    dropped,
  };
}

export function removeWidget(layout: Layout, uid: string): Layout {
  return layout.filter((p) => p.uid !== uid);
}

export function updateConfig(layout: Layout, uid: string, patch: Record<string, unknown>): Layout {
  return layout.map((p) => (p.uid === uid ? { ...p, config: { ...p.config, ...patch } } : p));
}

export function newUid(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}
