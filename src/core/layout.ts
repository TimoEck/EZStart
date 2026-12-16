import { SIZE_WIDTH, type Size } from './types';

export const COLS = 3;
export const ROWS = 3;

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
export function canPlace(layout: Layout, spot: Spot, ignoreUid?: string): boolean {
  const wanted = cellsOf(spot);
  const inside = wanted.every(([c, r]) => c >= 0 && c < COLS && r >= 0 && r < ROWS);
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
  if (spot.row < 0 || spot.row >= ROWS || spot.col < 0 || spot.col + width > COLS) return null;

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
    for (let col = 0; col + w <= COLS; col++) {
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
export function findFreeSpot(layout: Layout, size: Size): Spot | null {
  for (let row = 0; row < ROWS; row++) {
    for (let col = 0; col < COLS; col++) {
      if (canPlace(layout, { col, row, size })) return { col, row, size };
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

/** Moves a widget; other widgets in the target row move aside for it. */
export function moveWidget(layout: Layout, uid: string, col: number, row: number): Layout {
  const item = layout.find((p) => p.uid === uid);
  if (!item || (item.col === col && item.row === row)) return layout;
  const room = makeRoom(layout, { col, row, size: item.size }, uid);
  if (!room) return layout;
  return applyRoom(layout, room).map((p) => (p.uid === uid ? { ...p, col, row } : p));
}

/**
 * Resizes a widget within its row. It stays in place if possible; other
 * widgets in the row move aside, and only if it doesn't fit to the right does
 * it move left itself. If it doesn't fit at all, the layout stays unchanged.
 */
export function resizeWidget(layout: Layout, uid: string, size: Size): Layout {
  const item = layout.find((p) => p.uid === uid);
  if (!item || item.size === size) return layout;
  for (let col = Math.min(item.col, COLS - SIZE_WIDTH[size]); col >= 0; col--) {
    const room = makeRoom(layout, { col, row: item.row, size }, uid);
    if (room) return applyRoom(layout, room).map((p) => (p.uid === uid ? { ...p, col, size } : p));
  }
  return layout;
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
