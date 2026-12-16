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

/** Erste freie Stelle (Zeile für Zeile, von links) für diese Größe, sonst null. */
export function findFreeSpot(layout: Layout, size: Size): Spot | null {
  for (let row = 0; row < ROWS; row++) {
    for (let col = 0; col < COLS; col++) {
      if (canPlace(layout, { col, row, size })) return { col, row, size };
    }
  }
  return null;
}

export function addWidget(layout: Layout, placement: Placement): Layout {
  if (!canPlace(layout, placement)) return layout;
  return [...layout, placement];
}

export function moveWidget(layout: Layout, uid: string, col: number, row: number): Layout {
  const item = layout.find((p) => p.uid === uid);
  if (!item || !canPlace(layout, { col, row, size: item.size }, uid)) return layout;
  return layout.map((p) => (p.uid === uid ? { ...p, col, row } : p));
}

/**
 * Ändert die Größe eines Widgets in seiner Zeile. Es bleibt möglichst an seiner
 * Stelle und rückt nur so weit nach links, wie nötig. Passt es nicht, bleibt
 * das Layout unverändert.
 */
export function resizeWidget(layout: Layout, uid: string, size: Size): Layout {
  const item = layout.find((p) => p.uid === uid);
  if (!item || item.size === size) return layout;
  for (let col = Math.min(item.col, COLS - SIZE_WIDTH[size]); col >= 0; col--) {
    if (canPlace(layout, { col, row: item.row, size }, uid)) {
      return layout.map((p) => (p.uid === uid ? { ...p, col, size } : p));
    }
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
