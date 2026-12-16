import { describe, expect, it } from 'vitest';
import {
  addWidget, canPlace, cellsOf, findFreeSpot, makeRoom, moveWidget, removeWidget, resizeWidget, updateConfig,
  type Layout,
  type Placement,
} from './layout';

const item = (uid: string, col: number, row: number, size: Placement['size']): Placement => ({
  uid, type: 'clock', col, row, size, config: {},
});

describe('cellsOf', () => {
  it('belegt je Größe 1, 2 oder 3 Zellen nebeneinander', () => {
    expect(cellsOf({ col: 1, row: 2, size: 'sm' })).toEqual([[1, 2]]);
    expect(cellsOf({ col: 0, row: 0, size: 'md' })).toEqual([[0, 0], [1, 0]]);
    expect(cellsOf({ col: 0, row: 1, size: 'lg' })).toEqual([[0, 1], [1, 1], [2, 1]]);
  });
});

describe('canPlace', () => {
  const layout: Layout = [item('a', 0, 0, 'md')];

  it('erlaubt freie Zellen', () => {
    expect(canPlace(layout, { col: 2, row: 0, size: 'sm' })).toBe(true);
    expect(canPlace(layout, { col: 0, row: 1, size: 'lg' })).toBe(true);
  });

  it('verbietet belegte Zellen', () => {
    expect(canPlace(layout, { col: 1, row: 0, size: 'sm' })).toBe(false);
    expect(canPlace(layout, { col: 0, row: 0, size: 'lg' })).toBe(false);
  });

  it('verbietet Überstand über den Rand', () => {
    expect(canPlace([], { col: 2, row: 0, size: 'md' })).toBe(false);
    expect(canPlace([], { col: 1, row: 0, size: 'lg' })).toBe(false);
    expect(canPlace([], { col: 0, row: 3, size: 'sm' })).toBe(false);
  });

  it('ignoriert das Widget, das gerade verschoben wird', () => {
    expect(canPlace(layout, { col: 1, row: 0, size: 'md' }, 'a')).toBe(true);
  });
});

describe('Layout ändern', () => {
  it('fügt nur hinzu, wenn Platz ist', () => {
    const layout = addWidget([], item('a', 0, 0, 'lg'));
    expect(layout).toHaveLength(1);
    expect(addWidget(layout, item('b', 1, 0, 'sm'))).toBe(layout);
  });

  it('verschiebt nur an freie Stellen', () => {
    const layout: Layout = [item('a', 0, 0, 'sm'), item('b', 0, 1, 'lg')];
    expect(moveWidget(layout, 'a', 2, 2)[0]).toMatchObject({ col: 2, row: 2 });
    expect(moveWidget(layout, 'a', 0, 1)).toBe(layout);
  });

  it('entfernt und ändert Einstellungen', () => {
    const layout: Layout = [item('a', 0, 0, 'sm'), item('b', 1, 0, 'sm')];
    expect(removeWidget(layout, 'a').map((p) => p.uid)).toEqual(['b']);
    expect(updateConfig(layout, 'b', { hour12: true })[1].config).toEqual({ hour12: true });
  });

  it('findet die erste freie Stelle oder null', () => {
    expect(findFreeSpot([item('a', 0, 0, 'md')], 'md')).toEqual({ col: 0, row: 1, size: 'md' });
    const full: Layout = [item('a', 0, 0, 'lg'), item('b', 0, 1, 'lg'), item('c', 0, 2, 'md')];
    expect(findFreeSpot(full, 'sm')).toEqual({ col: 2, row: 2, size: 'sm' });
    expect(findFreeSpot(full, 'md')).toBeNull();
  });
});

describe('resizeWidget', () => {
  it('vergrößert an derselben Stelle, wenn Platz ist', () => {
    const layout: Layout = [item('a', 0, 0, 'sm')];
    expect(resizeWidget(layout, 'a', 'md')[0]).toMatchObject({ col: 0, size: 'md' });
  });

  it('rückt nach links, wenn es rechts nicht passt', () => {
    const layout: Layout = [item('a', 2, 0, 'sm')];
    expect(resizeWidget(layout, 'a', 'md')[0]).toMatchObject({ col: 1, size: 'md' });
    expect(resizeWidget(layout, 'a', 'lg')[0]).toMatchObject({ col: 0, size: 'lg' });
  });

  it('verkleinert an derselben Stelle', () => {
    const layout: Layout = [item('a', 0, 1, 'lg')];
    expect(resizeWidget(layout, 'a', 'sm')[0]).toMatchObject({ col: 0, row: 1, size: 'sm' });
  });

  it('bleibt unverändert, wenn in der Zeile kein Platz ist', () => {
    const layout: Layout = [item('a', 0, 0, 'sm'), item('b', 1, 0, 'sm'), item('c', 2, 0, 'sm')];
    expect(resizeWidget(layout, 'b', 'md')).toBe(layout);
    expect(resizeWidget(layout, 'c', 'lg')).toBe(layout);
  });
});

describe('Platz machen', () => {
  it('schiebt ein SM-Widget zur Seite, wenn ein MD-Widget auf seinem Feld landet', () => {
    const layout: Layout = [item('uhr', 0, 0, 'sm')];
    const next = addWidget(layout, item('gruss', 0, 0, 'md'));
    expect(next.find((p) => p.uid === 'uhr')).toMatchObject({ col: 2, row: 0 });
    expect(next.find((p) => p.uid === 'gruss')).toMatchObject({ col: 0, size: 'md' });
  });

  it('verschiebt so wenig wie möglich', () => {
    const layout: Layout = [item('a', 0, 0, 'sm'), item('b', 2, 0, 'sm')];
    const next = addWidget(layout, item('c', 1, 0, 'sm'));
    expect(next).toEqual([...layout, item('c', 1, 0, 'sm')]);
    expect(makeRoom([item('a', 1, 0, 'sm')], { col: 1, row: 0, size: 'sm' })?.get('a')).toBe(0);
  });

  it('tauscht beim Verschieben auf ein belegtes Nachbarfeld', () => {
    const layout: Layout = [item('a', 0, 0, 'sm'), item('b', 1, 0, 'sm')];
    const next = moveWidget(layout, 'a', 1, 0);
    expect(next.map((p) => [p.uid, p.col])).toEqual([['a', 1], ['b', 0]]);
  });

  it('schiebt beim Verschieben in eine andere Zeile dort zur Seite', () => {
    const layout: Layout = [item('a', 0, 0, 'md'), item('b', 0, 1, 'sm')];
    const next = moveWidget(layout, 'a', 0, 1);
    expect(next).toEqual([item('a', 0, 1, 'md'), item('b', 2, 1, 'sm')]);
  });

  it('lehnt ab, wenn die Zeile zu voll ist', () => {
    const layout: Layout = [item('a', 0, 0, 'md'), item('b', 2, 0, 'sm')];
    expect(addWidget(layout, item('c', 0, 0, 'md'))).toBe(layout);
    expect(makeRoom(layout, { col: 0, row: 0, size: 'md' })).toBeNull();
  });

  it('schiebt beim Vergrößern den Nachbarn zur Seite', () => {
    const layout: Layout = [item('a', 0, 0, 'sm'), item('b', 1, 0, 'sm')];
    expect(resizeWidget(layout, 'a', 'md')).toEqual([item('a', 0, 0, 'md'), item('b', 2, 0, 'sm')]);
  });
});
