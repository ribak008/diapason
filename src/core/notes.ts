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

/**
 * Spells `targetPc` on the letter `steps` letters above the root letter
 * (0 = same letter, 1 = next letter...). Null if more than `maxAccidentals` sharps or flats
 * would be needed (default 1, so double accidentals are refused).
 */
export function spellOnLetter(
  rootName: string,
  steps: number,
  targetPc: PitchClass,
  maxAccidentals: 1 | 2 = 1,
): string | null {
  const rootLetter = NATURAL_LETTERS.indexOf(rootName[0] as (typeof NATURAL_LETTERS)[number]);
  const letterIndex = (rootLetter + steps) % 7;
  const diff = pitchClassOf(targetPc - (NATURAL_PITCH_CLASSES[letterIndex] as number) + 6) - 6;
  if (Math.abs(diff) > maxAccidentals) return null;
  const accidentals = (diff > 0 ? '#' : 'b').repeat(Math.abs(diff));
  return (NATURAL_LETTERS[letterIndex] as string) + accidentals;
}
