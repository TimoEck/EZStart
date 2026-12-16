import type { IconNode } from 'lucide';
import type { Lang, Localized } from '../i18n';

/** Widget-Größen: SM = 1 Zelle, MD = 2 Zellen nebeneinander, LG = ganze Zeile. */
export type Size = 'sm' | 'md' | 'lg';

/** Breite einer Größe in Zellen. Alle Größen sind eine Zeile hoch. */
export const SIZE_WIDTH: Record<Size, number> = { sm: 1, md: 2, lg: 3 };

export const SIZE_LABEL: Record<Size, string> = { sm: 'SM', md: 'MD', lg: 'LG' };

/** Was ein Widget beim Einbauen vom Kern bekommt. */
export interface WidgetContext<C> {
  /** Größe, in der das Widget gerade steht. */
  size: Size;
  /** Sprache der Oberfläche, z. B. für eigene Texte des Widgets. */
  lang: Lang;
  /** Locale für Datum und Uhrzeit (`Intl`, `toLocaleDateString`), z. B. 'de-DE' oder 'en-GB'. */
  locale: string;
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
  /** Beschriftung der Zeile, z. B. `{ de: '12-Stunden-Format', en: '12-hour time' }`. */
  label: Localized;
  /** Optionaler kurzer Hinweis unter der Beschriftung. */
  hint?: Localized;
} & (
  | { type: 'toggle' }
  | { type: 'select'; options: Array<{ value: string; label: Localized }> }
  | { type: 'text'; placeholder?: Localized; maxLength?: number }
);

/** Der Vertrag, den jedes Widget erfüllt. */
export interface WidgetDefinition<C extends object = object> {
  /** Eindeutige, feste Kennung, z. B. 'clock'. Wird im gespeicherten Layout verwendet. */
  id: string;
  /** Name im Widget-Panel, in jeder Sprache. */
  name: Localized;
  /** Kurze Beschreibung im Widget-Panel, in jeder Sprache. */
  description?: Localized;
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
