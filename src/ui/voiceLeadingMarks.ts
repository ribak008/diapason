import type { ChordMarks } from '../core/voiceLeading';

const NOTES_PER_CHORD = 3;

export function emptyMarks(chordCount: number): readonly ChordMarks[] {
  return Array.from({ length: chordCount }, () => Array<number | null>(NOTES_PER_CHORD).fill(null));
}

export function isComplete(marks: ChordMarks): boolean {
  return marks.length === NOTES_PER_CHORD && marks.every((fret) => fret !== null);
}

/** Toggles or moves the single note of `string` in one chord; clicks outside the set are ignored. */
export function clickMark(
  all: readonly ChordMarks[],
  chordIndex: number,
  stringSet: number,
  string: number,
  fret: number,
): readonly ChordMarks[] {
  const slot = string - stringSet;
  if (slot < 0 || slot >= NOTES_PER_CHORD) return all;
  return all.map((marks, i) =>
    i === chordIndex ? marks.map((current, s) => (s === slot ? (current === fret ? null : fret) : current)) : marks,
  );
}

/** First incomplete chord after `active`, wrapping around; `active` when every chord is complete. */
export function nextActiveStep(all: readonly ChordMarks[], active: number): number {
  for (let offset = 1; offset < all.length; offset++) {
    const index = (active + offset) % all.length;
    if (!isComplete(all[index]!)) return index;
  }
  return active;
}

/** The step to activate after a click: moves on only when the click completed the active chord. */
export function advanceAfterClick(
  before: readonly ChordMarks[],
  after: readonly ChordMarks[],
  active: number,
): number {
  const completedNow = !isComplete(before[active]!) && isComplete(after[active]!);
  return completedNow ? nextActiveStep(after, active) : active;
}
