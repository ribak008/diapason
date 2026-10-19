import { pitchClassOf } from './notes';

const INTERVAL_NAMES = ['P1', 'm2', 'M2', 'm3', 'M3', 'P4', 'TT', 'P5', 'm6', 'M6', 'm7', 'M7'] as const;
const DEGREE_LABELS = ['1', 'b2', '2', 'b3', '3', '4', 'b5', '5', 'b6', '6', 'b7', '7'] as const;

const DEGREE_BASE: Readonly<Record<string, number>> = {
  '1': 0, '2': 2, '3': 4, '4': 5, '5': 7, '6': 9, '7': 11,
};

/** Interval name for a semitone distance. Exactly 12 is P8; other values wrap modulo the octave. */
export function intervalName(semitones: number): string {
  if (semitones === 12) return 'P8';
  return INTERVAL_NAMES[pitchClassOf(semitones)] as string;
}

/** Scale-degree label (1, b2, 2, ... 7) for a semitone distance from the root, modulo the octave. */
export function degreeLabel(semitones: number): string {
  return DEGREE_LABELS[pitchClassOf(semitones)] as string;
}

/** Parses a degree such as "1", "b3", "#4" into semitones above the root. */
export function degreeToSemitones(label: string): number {
  const match = /^(b|#)?([1-7])$/.exec(label);
  if (!match) throw new Error(`Invalid degree label: "${label}"`);
  const shift = match[1] === 'b' ? -1 : match[1] === '#' ? 1 : 0;
  return pitchClassOf((DEGREE_BASE[match[2] as string] as number) + shift);
}
