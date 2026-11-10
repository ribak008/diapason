import { type FretPosition, noteAt } from './fretboard';
import { midiToFrequency } from './intervalPractice';
import { type TriadShape, chordTriadShapes, compareTriadShapes } from './practice';
import type { VoiceLeadingPrompt } from './progressions';

/** The fret marked on each string of the set (slot 0 = lowest string); null = no note. */
export type ChordMarks = readonly (number | null)[];

/** The non-null marks as positions, lowest string first. */
export function marksToPositions(marks: ChordMarks, stringSet: number): FretPosition[] {
  return marks.flatMap((fret, slot) => (fret === null ? [] : [{ string: stringSet + slot, fret }]));
}

export interface VoiceMove {
  readonly string: number;
  readonly from: number;
  readonly to: number;
  /** to - from */
  readonly delta: number;
}

/** What each voice does going from one shape to the next, lowest string first. */
export function voiceMoves(from: TriadShape, to: TriadShape): readonly VoiceMove[] {
  return from.positions.map((position, slot) => {
    const target = to.positions[slot] as FretPosition;
    return { string: position.string, from: position.fret, to: target.fret, delta: target.fret - position.fret };
  });
}

/** The frets all voices travel in a change. */
export function movementTotal(from: TriadShape, to: TriadShape): number {
  return voiceMoves(from, to).reduce((sum, move) => sum + Math.abs(move.delta), 0);
}

/** The candidate with the least movement; ties go to the shape that sorts first. */
export function closestShape(
  reference: TriadShape,
  candidates: readonly TriadShape[],
): { readonly shape: TriadShape; readonly total: number } {
  let best: { shape: TriadShape; total: number } | undefined;
  for (const shape of candidates) {
    const total = movementTotal(reference, shape);
    if (!best || total < best.total || (total === best.total && compareTriadShapes(shape, best.shape) < 0)) {
      best = { shape, total };
    }
  }
  if (!best) throw new Error('closestShape needs at least one candidate');
  return best;
}

export interface ChangeResult {
  /** The change from chord `index` to chord `index + 1`. */
  readonly index: number;
  readonly reference: TriadShape;
  readonly owner: TriadShape | undefined;
  readonly ownerTotal: number | undefined;
  readonly minimum: number;
  readonly recommended: TriadShape;
  readonly correct: boolean;
}

export interface ProgressionResult {
  /** The owner's valid shape per chord. */
  readonly chords: readonly (TriadShape | undefined)[];
  readonly changes: readonly ChangeResult[];
  readonly correct: boolean;
  readonly recommendedChain: readonly TriadShape[];
}

function sameFrets(shape: TriadShape, positions: readonly FretPosition[]): boolean {
  return (
    shape.positions.length === positions.length &&
    shape.positions.every((p, i) => p.string === positions[i]?.string && p.fret === positions[i]?.fret)
  );
}

/**
 * Judges the owner's marks change by change. Each change starts from the owner's own previous chord when it is a
 * valid shape (so one mistake never cascades), otherwise from the recommended voicing of that chord.
 */
export function judgeProgression(
  prompt: VoiceLeadingPrompt,
  marks: readonly ChordMarks[],
  fretCount: 12 | 24,
): ProgressionResult {
  const shapesPerChord = prompt.chords.map((chord) => chordTriadShapes(chord, prompt.stringSet, fretCount));
  const chords = shapesPerChord.map((shapes, i): TriadShape | undefined => {
    const chordMarks = marks[i];
    if (!chordMarks || chordMarks.length !== 3 || chordMarks.some((fret) => fret === null)) return undefined;
    const positions = marksToPositions(chordMarks, prompt.stringSet);
    return shapes.find(
      (shape) => sameFrets(shape, positions) && (i > 0 || shape.inversion === prompt.firstInversion),
    );
  });

  const firstRecommended = (shapesPerChord[0] ?? []).find((shape) => shape.inversion === prompt.firstInversion);
  if (!firstRecommended) throw new Error('The first chord has no shape in the forced inversion');

  const changes: ChangeResult[] = [];
  for (let i = 0; i < prompt.chords.length - 1; i++) {
    const reference = chords[i] ?? (i === 0 ? firstRecommended : (changes[i - 1] as ChangeResult).recommended);
    const { shape: recommended, total: minimum } = closestShape(reference, shapesPerChord[i + 1] ?? []);
    const owner = chords[i + 1];
    const ownerTotal = owner ? movementTotal(reference, owner) : undefined;
    changes.push({
      index: i,
      reference,
      owner,
      ownerTotal,
      minimum,
      recommended,
      correct: owner !== undefined && ownerTotal === minimum,
    });
  }

  const recommendedChain: TriadShape[] = [chords[0] ?? firstRecommended];
  for (let i = 0; i < prompt.chords.length - 1; i++) {
    recommendedChain.push(closestShape(recommendedChain[i] as TriadShape, shapesPerChord[i + 1] ?? []).shape);
  }

  return {
    chords,
    changes,
    correct: chords[0] !== undefined && changes.every((change) => change.correct),
    recommendedChain,
  };
}

/** The pitch of each position, in Hz. */
export function chordFrequencies(positions: readonly FretPosition[]): number[] {
  return positions.map((position) => midiToFrequency(noteAt(position.string, position.fret).pitch));
}
