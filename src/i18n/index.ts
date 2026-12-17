/** UI languages. To add one, add it here; TypeScript then reports every missing translation. */
export const LANGS = ['de', 'en'] as const;
export type Lang = (typeof LANGS)[number];

/** A text in every language, e.g. `{ en: 'Clock', de: 'Uhr' }`. */
export type Localized = Record<Lang, string>;

/** A table of texts: plain strings, or functions for texts with values in them. */
export type Texts = Record<string, string | ((...args: never[]) => string)>;

/** The same table of texts in every language. */
export type Translations<T extends Texts> = Record<Lang, T>;

/**
 * A widget's own texts, one table per language. The German table sets the keys;
 * TypeScript reports a missing or extra text in any other language.
 *
 * ```ts
 * const texts = defineTexts({
 *   de: { placeholder: 'Suchen', copied: (n: number) => `${n} kopiert` },
 *   en: { placeholder: 'Search', copied: (n) => `${n} copied` },
 * });
 * ```
 */
export function defineTexts<T extends Texts>(
  texts: { de: T } & { [L in Exclude<Lang, 'de'>]: NoInfer<T> },
): Translations<T> {
  return texts;
}

/** Each language's name in itself, for the picker in the panel. */
export const LANG_NAMES: Record<Lang, string> = { de: 'Deutsch', en: 'English' };

/** What is picked in the panel: automatic from the browser, or fixed. */
export type LangChoice = 'auto' | Lang;

const STORAGE_KEY = 'ezstart.lang';

/** First supported language from the browser settings, otherwise English. */
export function detectLang(preferred: readonly string[]): Lang {
  for (const tag of preferred) {
    const base = tag.toLowerCase().split('-')[0];
    if ((LANGS as readonly string[]).includes(base)) return base as Lang;
  }
  return 'en';
}

export function resolveLang(choice: LangChoice, preferred: readonly string[]): Lang {
  return choice === 'auto' ? detectLang(preferred) : choice;
}

export function loadLangChoice(): LangChoice {
  const stored = localStorage.getItem(STORAGE_KEY);
  return (LANGS as readonly string[]).includes(stored ?? '') ? (stored as Lang) : 'auto';
}

export function saveLangChoice(choice: LangChoice) {
  if (choice === 'auto') localStorage.removeItem(STORAGE_KEY);
  else localStorage.setItem(STORAGE_KEY, choice);
}

let current: Lang = 'de';

function preferredLanguages(): readonly string[] {
  return navigator.languages?.length ? navigator.languages : [navigator.language];
}

/** Sets the language at startup. Must run before anything is drawn. */
export function initLang(): Lang {
  current = resolveLang(loadLangChoice(), preferredLanguages());
  document.documentElement.lang = current;
  return current;
}

/** The current language. */
export function lang(): Lang {
  return current;
}

/** Locale for dates and times: the browser's region if it matches the language (e.g. en-GB), otherwise the language. */
export function locale(): string {
  return preferredLanguages().find((tag) => tag.toLowerCase().split('-')[0] === current) ?? current;
}

/** The text in the current language. */
export function text(localized: Localized): string {
  return localized[current];
}
