import { normalizeSetting, type AnySetting } from './settings';
import type { WidgetDefinition } from './types';

/**
 * Cleans a widget's saved settings when a layout is loaded or imported: the
 * widget's `upgrade` brings older settings up to date, then every value of a
 * setting is checked against it. Values that don't fit are dropped, so the
 * widget's default applies. Keys that aren't settings stay as they are.
 */
export function cleanConfig(widget: WidgetDefinition, config: Record<string, unknown>): Record<string, unknown> {
  let result: Record<string, unknown> = { ...config };
  if (widget.upgrade) {
    try {
      result = { ...widget.upgrade(result) };
    } catch (error) {
      console.warn(`EZStart: settings of widget "${widget.id}" could not be upgraded.`, error);
    }
  }
  for (const setting of (widget.settings ?? []) as AnySetting[]) {
    if (!(setting.key in result)) continue;
    const value = normalizeSetting(setting, result[setting.key]);
    if (value === undefined) delete result[setting.key];
    else result[setting.key] = value;
  }
  return result;
}
