/** Longest name: fits the greeting in two lines, even in an MD widget on a phone. */
export const MAX_NAME = 24;

/** The name as typed or pasted: one line, at most MAX_NAME characters (not splitting emoji). */
export function limitName(value: string): string {
  return [...value.replace(/\s+/g, ' ')].slice(0, MAX_NAME).join('');
}

export type PartOfDay = 'morning' | 'day' | 'evening' | 'night';

/** Part of the day for an hour (0–23), to pick the greeting. */
export function partOfDay(hour: number): PartOfDay {
  if (hour >= 5 && hour < 11) return 'morning';
  if (hour >= 11 && hour < 18) return 'day';
  if (hour >= 18 && hour < 22) return 'evening';
  return 'night';
}
