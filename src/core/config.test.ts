import { Clock } from 'lucide';
import { describe, expect, it } from 'vitest';
import { cleanConfig } from './config';
import { defineWidget, type WidgetDefinition } from './types';

const widget = defineWidget({
  id: 'test',
  name: { de: 'Test', en: 'Test' },
  icon: Clock,
  sizes: ['sm'],
  defaults: { seconds: false, engine: 'a', name: '', items: [] as Array<{ url: string }> },
  settings: [
    { key: 'seconds', type: 'toggle', label: { de: 'S', en: 'S' } },
    {
      key: 'engine',
      type: 'select',
      label: { de: 'E', en: 'E' },
      options: [{ value: 'a', label: { de: 'A', en: 'A' } }],
    },
    { key: 'name', type: 'text', label: { de: 'N', en: 'N' }, maxLength: 5 },
    {
      key: 'items',
      type: 'list',
      label: { de: 'L', en: 'L' },
      addLabel: { de: '+', en: '+' },
      fields: [{ key: 'url', label: { de: 'U', en: 'U' } }],
    },
  ],
  mount() {},
}) as WidgetDefinition;

describe('cleanConfig', () => {
  it('keeps valid settings', () => {
    const config = { seconds: true, engine: 'a', name: 'Timo', items: [{ url: 'x.de' }] };
    expect(cleanConfig(widget, config)).toEqual(config);
  });

  it('drops values that do not fit, so the defaults apply', () => {
    expect(cleanConfig(widget, { engine: 'bing', name: 42, items: 'nope' })).toEqual({});
  });

  it('tidies values that can be fixed', () => {
    expect(cleanConfig(widget, { seconds: 'yes', name: '  Timothy ', items: [{ url: ' a.de ' }, {}, 3] })).toEqual({
      seconds: false,
      name: 'Timot',
      items: [{ url: 'a.de' }],
    });
  });

  it("keeps keys that aren't settings", () => {
    expect(cleanConfig(widget, { state: { open: true } })).toEqual({ state: { open: true } });
  });

  it("runs the widget's upgrade first, and survives a broken one", () => {
    const upgraded = { ...widget, upgrade: (c: Record<string, unknown>) => ({ ...c, name: c.title }) };
    expect(cleanConfig(upgraded, { title: 'Timo' })).toEqual({ title: 'Timo', name: 'Timo' });
    const broken = {
      ...widget,
      upgrade: () => {
        throw new Error('x');
      },
    };
    expect(cleanConfig(broken, { name: 'Timo' })).toEqual({ name: 'Timo' });
  });
});
