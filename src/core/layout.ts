import { SIZE_WIDTH, type Size } from './types';

export const COLS = 3;
export const ROWS = 3;

/** Ein Widget im Raster. `col`/`row` ist die linke Zelle (0-basiert). */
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

/** Alle Zellen, die ein Widget an dieser Stelle belegt. */
export function cellsOf({ col, row, size }: Spot): Array<[number, number]> {
  return Array.from({ length: SIZE_WIDTH[size] }, (_, i) => [col + i, row] as [number, number]);
}

/** Passt ein Widget an diese Stelle? `ignoreUid` lässt das Widget aus, das gerade verschoben wird. */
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
 * Macht in der Zeile von `spot` Platz: Andere Widgets dieser Zeile rutschen so
 * wenig wie möglich zur Seite. Gibt die neuen Spalten der verschobenen Widgets
 * zurück, oder null, wenn die Zeile nicht genug Platz hat.
 * `ignoreUid` ist das Widget, das gerade selbst bewegt wird.
 */
export function makeRoom(layout: Layout, spot: Spot, ignoreUid?: string): Map<string, number> | null {
  const width = SIZE_WIDTH[spot.size];
  if (spot.row < 0 || spot.row >= ROWS || spot.col < 0 || spot.col + width > COLS) return null;

  const others = layout.filter((p) => p.uid !== ignoreUid && p.row === spot.row);
  const occupied = new Set(cellsOf(spot).map(([c]) => c));
  let best: { cols: number[]; cost: number } | null = null;

  // Höchstens zwei andere Widgets in einer Zeile: alle Anordnungen durchprobieren.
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

/** Übernimmt die Spalten aus `makeRoom` ins Layout. */
function applyRoom(layout: Layout, room: Map<string, number>): Layout {
  return layout.map((p) => (room.has(p.uid) ? { ...p, col: room.get(p.uid)! } : p));
}

/** Erste freie Stelle (Zeile für Zeile, von links) für diese Größe, sonst null. */
export function findFreeSpot(layout: Layout, size: Size): Spot | null {
  for (let row = 0; row < ROWS; row++) {
    for (let col = 0; col < COLS; col++) {
      if (canPlace(layout, { col, row, size })) return { col, row, size };
    }
  }
  return null;
}

/** Fügt ein Widget hinzu; andere Widgets der Zeile rücken dafür zur Seite. */
export function addWidget(layout: Layout, placement: Placement): Layout {
  const room = makeRoom(layout, placement);
  if (!room) return layout;
  return [...applyRoom(layout, room), placement];
}

/** Verschiebt ein Widget; andere Widgets der Zielzeile rücken dafür zur Seite. */
export function moveWidget(layout: Layout, uid: string, col: number, row: number): Layout {
  const item = layout.find((p) => p.uid === uid);
  if (!item || (item.col === col && item.row === row)) return layout;
  const room = makeRoom(layout, { col, row, size: item.size }, uid);
  if (!room) return layout;
  return applyRoom(layout, room).map((p) => (p.uid === uid ? { ...p, col, row } : p));
}

/**
 * Ändert die Größe eines Widgets in seiner Zeile. Es bleibt möglichst an seiner
 * Stelle; andere Widgets der Zeile rücken zur Seite, und nur wenn es rechts
 * nicht passt, rückt es selbst nach links. Passt es gar nicht, bleibt das
 * Layout unverändert.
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
