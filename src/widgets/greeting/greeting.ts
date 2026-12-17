export type PartOfDay = 'morning' | 'day' | 'evening' | 'night';

/** Part of the day for an hour (0–23), to pick the greeting. */
export function partOfDay(hour: number): PartOfDay {
  if (hour >= 5 && hour < 11) return 'morning';
  if (hour >= 11 && hour < 18) return 'day';
  if (hour >= 18 && hour < 22) return 'evening';
  return 'night';
}
