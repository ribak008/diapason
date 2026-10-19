import { positions } from '../core/fretboard';
import { intervalFromDegree, intervalName } from '../core/intervals';
import { PitchClass, pitchClassOf, preferredNoteName } from '../core/notes';
import { Scale, scaleNotes } from '../core/scales';

export type DisplayMode = 'names' | 'degrees' | 'intervals';
export type HighlightRole = 'root' | 'other';

export interface HighlightedPosition {
  /** 0 = lowest string (see core/tuning.ts). */
  readonly string: number;
  readonly fret: number;
  readonly label: string;
  readonly role: HighlightRole;
}

/** Label for each pitch class that is part of the selection. */
export function buildLabelMap(
  root: PitchClass,
  scale: Scale | null,
  mode: DisplayMode,
): Map<PitchClass, string> {
  const rootPc = pitchClassOf(root);
  const labels = new Map<PitchClass, string>();
  if (!scale) {
    labels.set(
      rootPc,
      mode === 'names' ? preferredNoteName(rootPc) : mode === 'degrees' ? '1' : intervalName(0),
    );
    return labels;
  }
  const names = scaleNotes(rootPc, scale);
  scale.semitones.forEach((semitones, i) => {
    const label =
      mode === 'names'
        ? (names[i] as string)
        : mode === 'degrees'
          ? (scale.degrees[i] as string)
          : intervalFromDegree(scale.degrees[i] as string);
    labels.set(pitchClassOf(rootPc + semitones), label);
  });
  return labels;
}

/** Every fretboard position to highlight for the selection, root distinguished. */
export function computeHighlights(
  root: PitchClass,
  scale: Scale | null,
  mode: DisplayMode,
  fretCount: 12 | 24,
): HighlightedPosition[] {
  const rootPc = pitchClassOf(root);
  const result: HighlightedPosition[] = [];
  for (const [pc, label] of buildLabelMap(rootPc, scale, mode)) {
    const role: HighlightRole = pc === rootPc ? 'root' : 'other';
    for (const { string, fret } of positions(pc, fretCount)) {
      result.push({ string, fret, label, role });
    }
  }
  return result;
}
