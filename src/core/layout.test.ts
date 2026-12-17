import { afterEach, describe, expect, it } from 'vitest';
import {
  addWidget,
  canPlace,
  cellsOf,
  DEFAULT_GRID,
  findFreeSpot,
  fitLayout,
  isGridSize,
  type Layout,
  makeRoom,
  moveWidget,
  type Placement,
  removeWidget,
  resizeWidget,
  setGridSize,
  updateConfig,
} from './layout';

const item = (uid: string, col: number, row: number, size: Placement['size']): Placement => ({
  uid,
  type: 'clock',
  col,
  row,
  size,
  config: {},
});

describe('cellsOf', () => {
  it('takes 1, 2 or 3 cells side by side per size', () => {
    expect(cellsOf({ col: 1, row: 2, size: 'sm' })).toEqual([[1, 2]]);
    expect(cellsOf({ col: 0, row: 0, size: 'md' })).toEqual([
      [0, 0],
      [1, 0],
    ]);
    expect(cellsOf({ col: 0, row: 1, size: 'lg' })).toEqual([
      [0, 1],
      [1, 1],
      [2, 1],
    ]);
  });
});

describe('canPlace', () => {
  const layout: Layout = [item('a', 0, 0, 'md')];

  it('allows free cells', () => {
    expect(canPlace(layout, { col: 2, row: 0, size: 'sm' })).toBe(true);
    expect(canPlace(layout, { col: 0, row: 1, size: 'lg' })).toBe(true);
  });

  it('rejects taken cells', () => {
    expect(canPlace(layout, { col: 1, row: 0, size: 'sm' })).toBe(false);
    expect(canPlace(layout, { col: 0, row: 0, size: 'lg' })).toBe(false);
  });

  it('rejects overhanging the edge', () => {
    expect(canPlace([], { col: 2, row: 0, size: 'md' })).toBe(false);
    expect(canPlace([], { col: 1, row: 0, size: 'lg' })).toBe(false);
    expect(canPlace([], { col: 0, row: 3, size: 'sm' })).toBe(false);
  });

  it('ignores the widget being moved', () => {
    expect(canPlace(layout, { col: 1, row: 0, size: 'md' }, 'a')).toBe(true);
  });
});

describe('changing the layout', () => {
  it('adds only when there is room', () => {
    const layout = addWidget([], item('a', 0, 0, 'lg'));
    expect(layout).toHaveLength(1);
    expect(addWidget(layout, item('b', 1, 0, 'sm'))).toBe(layout);
  });

  it('moves only to free spots', () => {
    const layout: Layout = [item('a', 0, 0, 'sm'), item('c', 1, 0, 'sm'), item('b', 0, 1, 'lg')];
    expect(moveWidget(layout, 'a', 2, 2)[0]).toMatchObject({ col: 2, row: 2 });
    // The LG widget can't swap into row 1, where C stays.
    expect(moveWidget(layout, 'a', 0, 1)).toBe(layout);
  });

  it('removes widgets and changes settings', () => {
    const layout: Layout = [item('a', 0, 0, 'sm'), item('b', 1, 0, 'sm')];
    expect(removeWidget(layout, 'a').map((p) => p.uid)).toEqual(['b']);
    expect(updateConfig(layout, 'b', { hour12: true })[1].config).toEqual({ hour12: true });
  });

  it('finds the first free spot or null', () => {
    expect(findFreeSpot([item('a', 0, 0, 'md')], 'md')).toEqual({ col: 0, row: 1, size: 'md' });
    const full: Layout = [item('a', 0, 0, 'lg'), item('b', 0, 1, 'lg'), item('c', 0, 2, 'md')];
    expect(findFreeSpot(full, 'sm')).toEqual({ col: 2, row: 2, size: 'sm' });
    expect(findFreeSpot(full, 'md')).toBeNull();
  });
});

describe('resizeWidget', () => {
  it('grows in place when there is room', () => {
    const layout: Layout = [item('a', 0, 0, 'sm')];
    expect(resizeWidget(layout, 'a', 'md')[0]).toMatchObject({ col: 0, size: 'md' });
  });

  it('moves left when it does not fit to the right', () => {
    const layout: Layout = [item('a', 2, 0, 'sm')];
    expect(resizeWidget(layout, 'a', 'md')[0]).toMatchObject({ col: 1, size: 'md' });
    expect(resizeWidget(layout, 'a', 'lg')[0]).toMatchObject({ col: 0, size: 'lg' });
  });

  it('shrinks in place', () => {
    const layout: Layout = [item('a', 0, 1, 'lg')];
    expect(resizeWidget(layout, 'a', 'sm')[0]).toMatchObject({ col: 0, row: 1, size: 'sm' });
  });

  it('stays unchanged when the row has no room', () => {
    const layout: Layout = [item('a', 0, 0, 'sm'), item('b', 1, 0, 'sm'), item('c', 2, 0, 'sm')];
    expect(resizeWidget(layout, 'b', 'md')).toBe(layout);
    expect(resizeWidget(layout, 'c', 'lg')).toBe(layout);
  });
});

describe('making room', () => {
  it('moves an SM widget aside when an MD widget lands on its cell', () => {
    const layout: Layout = [item('uhr', 0, 0, 'sm')];
    const next = addWidget(layout, item('gruss', 0, 0, 'md'));
    expect(next.find((p) => p.uid === 'uhr')).toMatchObject({ col: 2, row: 0 });
    expect(next.find((p) => p.uid === 'gruss')).toMatchObject({ col: 0, size: 'md' });
  });

  it('moves as little as possible', () => {
    const layout: Layout = [item('a', 0, 0, 'sm'), item('b', 2, 0, 'sm')];
    const next = addWidget(layout, item('c', 1, 0, 'sm'));
    expect(next).toEqual([...layout, item('c', 1, 0, 'sm')]);
    expect(makeRoom([item('a', 1, 0, 'sm')], { col: 1, row: 0, size: 'sm' })?.get('a')).toBe(0);
  });

  it('swaps when moving onto a taken neighboring cell', () => {
    const layout: Layout = [item('a', 0, 0, 'sm'), item('b', 1, 0, 'sm')];
    const next = moveWidget(layout, 'a', 1, 0);
    expect(next.map((p) => [p.uid, p.col])).toEqual([
      ['a', 1],
      ['b', 0],
    ]);
  });

  it('makes room when moving into another row', () => {
    const layout: Layout = [item('a', 0, 0, 'md'), item('b', 0, 1, 'sm')];
    const next = moveWidget(layout, 'a', 0, 1);
    expect(next).toEqual([item('a', 0, 1, 'md'), item('b', 2, 1, 'sm')]);
  });

  it('swaps rows when the target row has no room to move aside', () => {
    // 3 columns: an MD widget dragged onto another MD widget in another row.
    const layout: Layout = [item('a', 0, 1, 'md'), item('b', 0, 2, 'md'), item('c', 2, 1, 'sm')];
    expect(moveWidget(layout, 'b', 0, 1)).toEqual([
      item('a', 0, 2, 'md'),
      item('b', 0, 1, 'md'),
      item('c', 2, 1, 'sm'),
    ]);
    // Dropped one cell further right: the MD widget in the way still swaps.
    const shifted: Layout = [item('a', 0, 1, 'md'), item('b', 0, 2, 'md')];
    expect(moveWidget(shifted, 'b', 1, 1)).toEqual([item('a', 0, 2, 'md'), item('b', 1, 1, 'md')]);
    // Two SM widgets in the way go side by side to the old place.
    const two: Layout = [item('a', 0, 0, 'sm'), item('b', 1, 0, 'sm'), item('c', 2, 0, 'sm'), item('d', 0, 1, 'md')];
    expect(moveWidget(two, 'd', 0, 0)).toEqual([
      item('a', 0, 1, 'sm'),
      item('b', 1, 1, 'sm'),
      item('c', 2, 0, 'sm'),
      item('d', 0, 0, 'md'),
    ]);
  });

  it('does not swap when the widgets in the way do not fit the old place', () => {
    // An SM widget onto an LG one: the LG one doesn't fit next to the SM one left behind.
    const layout: Layout = [item('a', 0, 0, 'lg'), item('b', 0, 1, 'sm'), item('c', 1, 1, 'sm')];
    expect(moveWidget(layout, 'b', 0, 0)).toBe(layout);
  });

  it('refuses when the row is too full', () => {
    const layout: Layout = [item('a', 0, 0, 'md'), item('b', 2, 0, 'sm')];
    expect(addWidget(layout, item('c', 0, 0, 'md'))).toBe(layout);
    expect(makeRoom(layout, { col: 0, row: 0, size: 'md' })).toBeNull();
  });

  it('moves the neighbor aside when growing', () => {
    const layout: Layout = [item('a', 0, 0, 'sm'), item('b', 1, 0, 'sm')];
    expect(resizeWidget(layout, 'a', 'md')).toEqual([item('a', 0, 0, 'md'), item('b', 2, 0, 'sm')]);
  });
});

describe('grid size', () => {
  afterEach(() => setGridSize(DEFAULT_GRID));

  it('places within the current grid', () => {
    expect(canPlace([], { col: 3, row: 0, size: 'sm' })).toBe(false);
    setGridSize({ cols: 4, rows: 4 });
    expect(canPlace([], { col: 3, row: 3, size: 'sm' })).toBe(true);
    expect(findFreeSpot([item('a', 0, 0, 'lg')], 'sm')).toEqual({ col: 3, row: 0, size: 'sm' });
  });

  it('only knows the offered sizes', () => {
    expect(isGridSize({ cols: 4, rows: 3 })).toBe(true);
    expect(isGridSize({ cols: 5, rows: 3 })).toBe(false);
    expect(isGridSize(null)).toBe(false);
  });
});

describe('fitLayout', () => {
  it('keeps everything when the grid grows', () => {
    const layout = [item('a', 0, 0, 'lg'), item('b', 2, 1, 'sm')];
    expect(fitLayout(layout, { cols: 4, rows: 4 })).toEqual({ layout, moved: 0, dropped: 0 });
  });

  it('moves widgets left in their row, else to a free spot', () => {
    const layout = [item('a', 1, 0, 'lg'), item('b', 3, 1, 'sm'), item('c', 0, 3, 'md')];
    const result = fitLayout(layout, { cols: 3, rows: 3 });
    expect(result.layout).toEqual([item('a', 0, 0, 'lg'), item('b', 2, 1, 'sm'), item('c', 0, 1, 'md')]);
    expect(result).toMatchObject({ moved: 3, dropped: 0 });
  });

  it('drops what has no room left', () => {
    const full = [0, 1, 2, 3].map((row) => item(`r${row}`, 0, row, 'lg'));
    const result = fitLayout(full, { cols: 3, rows: 3 });
    expect(result.layout.map((p) => p.uid)).toEqual(['r0', 'r1', 'r2']);
    expect(result).toMatchObject({ moved: 0, dropped: 1 });
  });
});
