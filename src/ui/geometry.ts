/** Pure fretboard geometry. Coordinates are relative to the nut (x) and the top string (y). */

/** Center of the open-string column, left of the nut. */
export const OPEN_COLUMN_X = -24;

/** Distance of a fret line from the nut, fraction of the scale length (twelfth-root-of-two rule). */
const scaleFraction = (fret: number): number => 1 - Math.pow(2, -fret / 12);

/** X of a fret line, scaled so the last shown fret lands exactly on `boardWidth`. */
export function fretLineX(fret: number, fretCount: number, boardWidth: number): number {
  return (scaleFraction(fret) / scaleFraction(fretCount)) * boardWidth;
}

/** X of the center of a note dot: midway between fret lines, or the open column for fret 0. */
export function noteCenterX(fret: number, fretCount: number, boardWidth: number): number {
  if (fret === 0) return OPEN_COLUMN_X;
  return (fretLineX(fret - 1, fretCount, boardWidth) + fretLineX(fret, fretCount, boardWidth)) / 2;
}

/** Y of a string. String index 0 is the lowest string and is drawn at the bottom. */
export function stringY(string: number, stringCount: number, boardHeight: number): number {
  return (stringCount - 1 - string) * (boardHeight / (stringCount - 1));
}

export interface FretMarker {
  readonly fret: number;
  readonly double: boolean;
}

const SINGLE_MARKERS = [3, 5, 7, 9, 15, 17, 19, 21];
const DOUBLE_MARKERS = [12, 24];

export function markerFrets(fretCount: number): FretMarker[] {
  return [
    ...SINGLE_MARKERS.map((fret) => ({ fret, double: false })),
    ...DOUBLE_MARKERS.map((fret) => ({ fret, double: true })),
  ]
    .filter((m) => m.fret <= fretCount)
    .sort((a, b) => a.fret - b.fret);
}

export function fretLabelFrets(fretCount: number): number[] {
  return Array.from({ length: fretCount }, (_, i) => i + 1);
}
