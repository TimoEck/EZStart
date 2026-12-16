/** Sprachen der Oberfläche. Eine neue Sprache: hier ergänzen, dann meldet TypeScript jede fehlende Übersetzung. */
export const LANGS = ['de', 'en'] as const;
export type Lang = (typeof LANGS)[number];

/** Ein Text in allen Sprachen, z. B. `{ de: 'Uhr', en: 'Clock' }`. */
export type Localized = Record<Lang, string>;

/** Name jeder Sprache in ihr selbst, für die Auswahl im Panel. */
export const LANG_NAMES: Record<Lang, string> = { de: 'Deutsch', en: 'English' };

/** Was im Panel gewählt ist: automatisch nach Browser oder fest. */
export type LangChoice = 'auto' | Lang;

const STORAGE_KEY = 'ezstart.lang';

/** Erste unterstützte Sprache aus den Browser-Einstellungen, sonst Englisch. */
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

/** Legt die Sprache beim Start fest. Muss vor dem ersten Zeichnen laufen. */
export function initLang(): Lang {
  current = resolveLang(loadLangChoice(), preferredLanguages());
  document.documentElement.lang = current;
  return current;
}

/** Aktuelle Sprache. */
export function lang(): Lang {
  return current;
}

/** Locale für Datum und Uhrzeit: die Browser-Region, wenn sie zur Sprache passt (z. B. en-GB), sonst die Sprache. */
export function locale(): string {
  return preferredLanguages().find((tag) => tag.toLowerCase().split('-')[0] === current) ?? current;
}

/** Text in der aktuellen Sprache. */
export function text(localized: Localized): string {
  return localized[current];
}
