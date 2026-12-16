import type { WidgetDefinition } from './types';

/**
 * Finds all widgets automatically: every folder in src/widgets/ with an
 * index.ts that exports a widget definition as default.
 * A new widget therefore needs no change to the core.
 */
const modules = import.meta.glob<{ default: WidgetDefinition }>('../widgets/*/index.ts', {
  eager: true,
});

export const widgets = new Map<string, WidgetDefinition>();

for (const [path, module] of Object.entries(modules)) {
  const widget = module.default;
  if (!widget?.id) {
    console.warn(`EZStart: ${path} does not export a widget definition.`);
  } else if (widgets.has(widget.id)) {
    console.warn(`EZStart: duplicate widget ID "${widget.id}" (${path}).`);
  } else {
    widgets.set(widget.id, widget);
  }
}
