import { pitchClassOf } from './notes';

const INTERVAL_NAMES = ['J1', 'm2', 'M2', 'm3', 'M3', 'J4', 'dis5', 'J5', 'm6', 'M6', 'm7', 'M7'] as const;
const DEGREE_LABELS = ['1', 'b2', '2', 'b3', '3', '4', 'b5', '5', 'b6', '6', 'b7', '7'] as const;

const DEGREE_BASE: Readonly<Record<string, number>> = {
  '1': 0, '2': 2, '3': 4, '4': 5, '5': 7, '6': 9, '7': 11,
};

/** Interval name for a semitone distance. Exactly 12 is J8; other values wrap modulo the octave. */
export function intervalName(semitones: number): string {
  if (semitones === 12) return 'J8';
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

const DEGREE_INTERVALS: Readonly<Record<string, string>> = {
  '1': 'J1',
  b2: 'm2',
  '2': 'M2',
  b3: 'm3',
  '3': 'M3',
  '4': 'J4',
  '#4': 'aug4',
  b5: 'dis5',
  '5': 'J5',
  '#5': 'aug5',
  b6: 'm6',
  '6': 'M6',
  bb7: 'dis7',
  b7: 'm7',
  '7': 'M7',
  '9': 'M9',
  '#11': 'aug11',
};

/** Interval name from a spelled degree label, so the tritone is aug4 or dis5 depending on the degree. */
export function intervalFromDegree(degree: string): string {
  const name = DEGREE_INTERVALS[degree];
  if (name === undefined) throw new Error(`Invalid degree label: "${degree}"`);
  return name;
}
