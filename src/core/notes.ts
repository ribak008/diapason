/** A pitch class: integer 0-11, where 0 = C. */
export type PitchClass = number;

export type Accidental = 'sharp' | 'flat';

const SHARP_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'] as const;
const FLAT_NAMES = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'] as const;

/** Pitch class of each natural letter, indexed C D E F G A B. */
export const NATURAL_LETTERS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'] as const;
export const NATURAL_PITCH_CLASSES = [0, 2, 4, 5, 7, 9, 11] as const;

/** Wraps any integer (MIDI number, semitone count, negative) into 0-11. */
export function pitchClassOf(value: number): PitchClass {
  return ((value % 12) + 12) % 12;
}

export function noteName(pitchClass: PitchClass, accidental: Accidental = 'sharp'): string {
  const pc = pitchClassOf(pitchClass);
  return (accidental === 'sharp' ? SHARP_NAMES : FLAT_NAMES)[pc] as string;
}

/** Parses names such as "C", "F#", "Bb", "E#", "Cb" into a pitch class. */
export function parseNote(name: string): PitchClass {
  const match = /^([A-G])(#|b)?$/.exec(name);
  if (!match) throw new Error(`Invalid note name: "${name}"`);
  const letterIndex = NATURAL_LETTERS.indexOf(match[1] as (typeof NATURAL_LETTERS)[number]);
  const base = NATURAL_PITCH_CLASSES[letterIndex] as number;
  const shift = match[2] === '#' ? 1 : match[2] === 'b' ? -1 : 0;
  return pitchClassOf(base + shift);
}

const PREFERRED_NAMES = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'] as const;

/** Default spelling for a bare pitch class: flats, except F# for 6. */
export function preferredNoteName(pitchClass: PitchClass): string {
  return PREFERRED_NAMES[pitchClassOf(pitchClass)] as string;
}
