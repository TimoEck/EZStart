import type { WidgetDefinition } from './types';

/**
 * Findet alle Widgets automatisch: jeder Ordner unter src/widgets/ mit einer
 * index.ts, die eine Widget-Definition als default exportiert.
 * Ein neues Widget braucht deshalb keine Änderung am Kern.
 */
const modules = import.meta.glob<{ default: WidgetDefinition }>('../widgets/*/index.ts', {
  eager: true,
});

export const widgets = new Map<string, WidgetDefinition>();

for (const [path, module] of Object.entries(modules)) {
  const widget = module.default;
  if (!widget?.id) {
    console.warn(`EZStart: ${path} exportiert keine Widget-Definition.`);
  } else if (widgets.has(widget.id)) {
    console.warn(`EZStart: Widget-ID "${widget.id}" ist doppelt (${path}).`);
  } else {
    widgets.set(widget.id, widget);
  }
}
