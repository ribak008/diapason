/**
 * Indexing convention (single source of truth for the whole app):
 * `strings[0]` is the LOWEST-pitched string (low E), `strings[last]` the highest.
 * The UI draws the highest string on top, so it flips the index when rendering.
 * Values are MIDI numbers of the open strings.
 */
export interface Tuning {
  readonly name: string;
  readonly strings: readonly number[];
}

/** E2 A2 D3 G3 B3 E4 */
export const STANDARD_GUITAR: Tuning = {
  name: 'Standard',
  strings: [40, 45, 50, 55, 59, 64],
};
