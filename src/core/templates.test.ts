import { describe, expect, it } from 'vitest';
import { widgets } from './registry';
import { parseLayout, serializeLayout } from './storage';
import { TEMPLATES, templateLayout } from './templates';

describe('templates', () => {
  it('are valid layouts for the 3×3 grid: known widgets, offered sizes, no overlaps', () => {
    for (const template of TEMPLATES) {
      const saved = { grid: { cols: 3, rows: 3 }, items: templateLayout(template, widgets) };
      // Loading drops anything invalid, so a valid template comes back in full.
      const loaded = parseLayout(serializeLayout(saved), widgets)!;
      const places = (items: typeof saved.items) => items.map((p) => [p.type, p.col, p.row, p.size]);
      expect(places(loaded.items), template.id).toEqual(places(saved.items));
      expect(saved.items, template.id).toHaveLength(template.items.length);
    }
  });

  it('get fresh IDs each time', () => {
    const [a, b] = [templateLayout(TEMPLATES[0], widgets), templateLayout(TEMPLATES[0], widgets)];
    expect(a.map((p) => p.uid)).not.toEqual(b.map((p) => p.uid));
  });

  it('leave out widgets that do not exist', () => {
    const only = new Map([...widgets].filter(([id]) => id === 'clock'));
    expect(templateLayout(TEMPLATES[0], only).map((p) => p.type)).toEqual(['clock']);
  });
});
