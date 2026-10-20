import { ChordTone } from '../core/chords';
import { positions } from '../core/fretboard';
import { intervalFromDegree, intervalName } from '../core/intervals';
import { PitchClass, parseNote, pitchClassOf, preferredNoteName } from '../core/notes';
import { Scale, scaleNotes } from '../core/scales';

export type DisplayMode = 'names' | 'degrees' | 'intervals';
export type HighlightRole = 'root' | 'other';

export interface HighlightedPosition {
  /** 0 = lowest string (see core/tuning.ts). */
  readonly string: number;
  readonly fret: number;
  readonly label: string;
  readonly role: HighlightRole;
  /** Drawn with a ring on top of the dot (the triad a practice prompt asks for). */
  readonly marked?: boolean;
}

/** Label for each pitch class that is part of the selection. A string root fixes the note spelling. */
export function buildLabelMap(
  root: PitchClass | string,
  scale: Scale | null,
  mode: DisplayMode,
): Map<PitchClass, string> {
  const rootPc = typeof root === 'string' ? parseNote(root) : pitchClassOf(root);
  const labels = new Map<PitchClass, string>();
  if (!scale) {
    const rootName = typeof root === 'string' ? root : preferredNoteName(rootPc);
    labels.set(rootPc, mode === 'names' ? rootName : mode === 'degrees' ? '1' : intervalName(0));
    return labels;
  }
  const names = scaleNotes(typeof root === 'string' ? root : rootPc, scale);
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
  root: PitchClass | string,
  scale: Scale | null,
  mode: DisplayMode,
  fretCount: 12 | 24,
): HighlightedPosition[] {
  const rootPc = typeof root === 'string' ? parseNote(root) : pitchClassOf(root);
  const result: HighlightedPosition[] = [];
  for (const [pc, label] of buildLabelMap(root, scale, mode)) {
    const role: HighlightRole = pc === rootPc ? 'root' : 'other';
    for (const { string, fret } of positions(pc, fretCount)) {
      result.push({ string, fret, label, role });
    }
  }
  return result;
}

/** Every position of each chord tone; the chord root (degree 1) distinguished. Degree and interval labels are relative to the chord root. */
export function computeChordHighlights(
  tones: readonly ChordTone[],
  mode: DisplayMode,
  fretCount: 12 | 24,
): HighlightedPosition[] {
  const result: HighlightedPosition[] = [];
  for (const tone of tones) {
    const label = mode === 'names' ? tone.note : mode === 'degrees' ? tone.degree : tone.interval;
    const role: HighlightRole = tone.degree === '1' ? 'root' : 'other';
    for (const { string, fret } of positions(tone.pitchClass, fretCount)) {
      result.push({ string, fret, label, role });
    }
  }
  return result;
}
