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
