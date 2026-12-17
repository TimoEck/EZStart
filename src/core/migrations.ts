/**
 * Brings saved and exported layouts from older versions of EZStart up to date.
 *
 * Every change to the format gets a step here and raises LAYOUT_VERSION by one.
 * A released step never changes again, since saved layouts out there depend on it.
 * Widget settings have their own `upgrade` in the widget definition.
 */
type Data = Record<string, unknown>;

/** STEPS[0] turns version 1 into 2, STEPS[1] turns 2 into 3, and so on. */
const STEPS: Array<(data: Data) => Data> = [
  // 1 → 2: the grid size became selectable (3×3 before).
  (data) => ({ ...data, grid: data.grid ?? { cols: 3, rows: 3 } }),
];

export const LAYOUT_VERSION = STEPS.length + 1;

/**
 * Runs the steps from the layout's version up to the current one. Layouts
 * without a version are version 1. A layout from a newer EZStart is left as it
 * is and read as far as possible.
 */
export function migrate(data: Data): Data {
  const from = data.version;
  let version = typeof from === 'number' && Number.isInteger(from) && from >= 1 ? from : 1;
  if (version > LAYOUT_VERSION) return data;
  let result = data;
  for (; version < LAYOUT_VERSION; version++) result = STEPS[version - 1](result);
  return { ...result, version };
}
