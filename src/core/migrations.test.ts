import { describe, expect, it } from 'vitest';
import { LAYOUT_VERSION, migrate } from './migrations';

describe('migrate', () => {
  it('brings layouts without a version (version 1) up to date', () => {
    expect(migrate({ items: [] })).toEqual({ items: [], grid: { cols: 3, rows: 3 }, version: LAYOUT_VERSION });
  });

  it('keeps what an older version already had', () => {
    const grid = { cols: 4, rows: 3 };
    expect(migrate({ version: 1, grid, items: [] }).grid).toEqual(grid);
  });

  it('leaves current layouts and layouts from a newer EZStart unchanged', () => {
    const current = { version: LAYOUT_VERSION, grid: { cols: 3, rows: 4 }, items: [] };
    expect(migrate(current)).toEqual(current);
    const newer = { version: LAYOUT_VERSION + 1, items: [] };
    expect(migrate(newer)).toBe(newer);
  });

  it('treats a broken version as version 1', () => {
    expect(migrate({ version: 'x', items: [] }).version).toBe(LAYOUT_VERSION);
  });
});
