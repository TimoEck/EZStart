import type { IconNode } from 'lucide';
import type { Lang, Localized, Texts, Translations } from '../i18n';

/** Widget sizes: SM = 1 cell, MD = 2 cells side by side, LG = the whole row. */
export type Size = 'sm' | 'md' | 'lg';

/** Width of a size in cells. Every size is one row tall. */
export const SIZE_WIDTH: Record<Size, number> = { sm: 1, md: 2, lg: 3 };

export const SIZE_LABEL: Record<Size, string> = { sm: 'SM', md: 'MD', lg: 'LG' };

/** A widget's sizes from small to large, for size pickers. */
export function sizesInOrder(sizes: readonly Size[]): Size[] {
  return (['sm', 'md', 'lg'] as const).filter((size) => sizes.includes(size));
}

/** What a widget gets from the core when it is mounted. */
export interface WidgetContext<C, T extends Texts = Texts> {
  /** The widget's current size. */
  size: Size;
  /** The widget's own texts (`texts`) in the current language. */
  t: T;
  /** UI language. For texts, use `t`. */
  lang: Lang;
  /** Locale for dates and times (`Intl`, `toLocaleDateString`), e.g. 'en-GB' or 'de-DE'. */
  locale: string;
  /** This widget's saved settings (merged with the defaults). */
  config: C;
  /** Changes settings and saves them. Does not redraw. */
  setConfig(patch: Partial<C>): void;
  /**
   * Opens the widget's settings sheet, e.g. from a "Add links" button in an
   * empty state. Works outside customizing too. Only for widgets with `settings`.
   */
  openSettings(): void;
}

/** An entry in a list setting: one string per field. */
export type ListItem = Record<string, string>;

/** One field of an entry in a list setting, e.g. a link's name or address. */
export interface ListField {
  key: string;
  label: Localized;
  placeholder?: Localized;
  /** 'url' gives the field a URL keyboard and turns off autocorrect. */
  kind?: 'text' | 'url';
  maxLength?: number;
  /**
   * Optional check. Returns a short message shown below the field when the entry
   * can't be used as it is, e.g. `{ en: 'Address missing', de: 'Adresse fehlt' }`.
   */
  check?(value: string, item: ListItem): Localized | null;
}

/**
 * A setting the core shows in the widget's settings sheet.
 * `key` is the field in `config` that the setting changes.
 */
export type Setting<C> = {
  key: Extract<keyof C, string>;
  /** The row's label, e.g. `{ en: '12-hour time', de: '12-Stunden-Format' }`. */
  label: Localized;
  /** Optional short note below the label. */
  hint?: Localized;
} & (
  | { type: 'toggle' }
  | { type: 'select'; options: Array<{ value: string; label: Localized }> }
  | { type: 'text'; placeholder?: Localized; maxLength?: number }
  | { type: 'list'; fields: ListField[]; addLabel: Localized; maxItems?: number }
);

/** The contract every widget fulfills. */
export interface WidgetDefinition<C extends object = object, T extends Texts = Texts> {
  /** Unique, fixed identifier, e.g. 'clock'. Used in the saved layout. */
  id: string;
  /** Name in the widget panel, in every language. */
  name: Localized;
  /** Short description in the widget panel, in every language. */
  description?: Localized;
  /** Panel icon from Lucide (https://lucide.dev), e.g. `Clock` from 'lucide'. */
  icon: IconNode;
  /** Allowed sizes. The first one is preselected in the panel. */
  sizes: Size[];
  /** Defaults for config. */
  defaults: C;
  /** Texts the widget draws itself, made with `defineTexts`. `mount` gets them as `ctx.t`. */
  texts?: Translations<T>;
  /** Settings reachable via ⚙︎ while customizing. Without any, there is no ⚙︎. */
  settings?: Setting<C>[];
  /**
   * Optional: brings settings saved by an older version of the widget up to
   * date. Runs whenever a layout is loaded or imported, so it must leave
   * settings that are already current unchanged. Afterwards the core checks
   * every value against `settings` and drops what doesn't fit.
   */
  upgrade?(config: Record<string, unknown>): Record<string, unknown>;
  /**
   * Draws the widget into `el`. Optionally returns a cleanup function (stop
   * timers, remove listeners); it runs before the widget is removed or
   * redrawn.
   */
  // biome-ignore lint/suspicious/noConfusingVoidType: a widget may return nothing or a cleanup function.
  mount(el: HTMLElement, ctx: WidgetContext<C, T>): void | (() => void);
}

/** Helper for widgets: returns the definition unchanged, but type-checked. */
export function defineWidget<C extends object, T extends Texts = Record<never, never>>(
  definition: WidgetDefinition<C, T>,
): WidgetDefinition<C, T> {
  return definition;
}
