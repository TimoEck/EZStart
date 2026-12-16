import type { IconNode } from 'lucide';

/** Widget-Größen: SM = 1 Zelle, MD = 2 Zellen nebeneinander, LG = ganze Zeile. */
export type Size = 'sm' | 'md' | 'lg';

/** Breite einer Größe in Zellen. Alle Größen sind eine Zeile hoch. */
export const SIZE_WIDTH: Record<Size, number> = { sm: 1, md: 2, lg: 3 };

export const SIZE_LABEL: Record<Size, string> = { sm: 'SM', md: 'MD', lg: 'LG' };

/** Was ein Widget beim Einbauen vom Kern bekommt. */
export interface WidgetContext<C> {
  /** Größe, in der das Widget gerade steht. */
  size: Size;
  /** Gespeicherte Einstellungen dieses Widgets (mit den Voreinstellungen ergänzt). */
  config: C;
  /** Einstellungen ändern und dauerhaft speichern. Zeichnet nicht neu. */
  setConfig(patch: Partial<C>): void;
}

/**
 * Eine Einstellung, die der Kern im Einstellungs-Blatt des Widgets anzeigt.
 * `key` ist das Feld in `config`, das die Einstellung ändert.
 */
export type Setting<C> = {
  key: Extract<keyof C, string>;
  /** Beschriftung der Zeile, z. B. „12-Stunden-Format“. */
  label: string;
  /** Optionaler kurzer Hinweis unter der Beschriftung. */
  hint?: string;
} & (
  | { type: 'toggle' }
  | { type: 'select'; options: Array<{ value: string; label: string }> }
  | { type: 'text'; placeholder?: string; maxLength?: number }
);

/** Der Vertrag, den jedes Widget erfüllt. */
export interface WidgetDefinition<C extends object = object> {
  /** Eindeutige, feste Kennung, z. B. 'clock'. Wird im gespeicherten Layout verwendet. */
  id: string;
  /** Name im Widget-Panel. */
  name: string;
  /** Kurze Beschreibung im Widget-Panel. */
  description?: string;
  /** Symbol im Panel, aus Lucide (https://lucide.dev), z. B. `Clock` aus 'lucide'. */
  icon: IconNode;
  /** Erlaubte Größen. Die erste ist die Vorauswahl im Panel. */
  sizes: Size[];
  /** Voreinstellungen für config. */
  defaults: C;
  /** Einstellungen, die im Bearbeiten-Modus über ⚙︎ erreichbar sind. Ohne Angabe kein ⚙︎. */
  settings?: Setting<C>[];
  /**
   * Zeichnet das Widget in `el`. Optional eine Aufräumfunktion zurückgeben
   * (Timer stoppen, Listener entfernen); sie läuft, bevor das Widget entfernt
   * oder neu gezeichnet wird.
   */
  mount(el: HTMLElement, ctx: WidgetContext<C>): void | (() => void);
}

/** Hilfsfunktion für Widgets: liefert die Definition unverändert, aber typgeprüft. */
export function defineWidget<C extends object>(definition: WidgetDefinition<C>): WidgetDefinition<C> {
  return definition;
}
