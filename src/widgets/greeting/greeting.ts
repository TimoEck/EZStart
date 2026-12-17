import type { Lang } from '../../i18n';

type Part = 'morning' | 'day' | 'evening' | 'night';

const GREETINGS: Record<Lang, Record<Part, string>> = {
  de: { morning: 'Guten Morgen', day: 'Guten Tag', evening: 'Guten Abend', night: 'Gute Nacht' },
  en: { morning: 'Good morning', day: 'Good afternoon', evening: 'Good evening', night: 'Good night' },
};

/** Greeting by time of day (hour 0–23) in the given language. */
export function greetingFor(hour: number, lang: Lang = 'de'): string {
  const part: Part =
    hour >= 5 && hour < 11
      ? 'morning'
      : hour >= 11 && hour < 18
        ? 'day'
        : hour >= 18 && hour < 22
          ? 'evening'
          : 'night';
  return GREETINGS[lang][part];
}
