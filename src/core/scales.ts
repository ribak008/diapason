import { degreeToSemitones } from './intervals';
import {
  NATURAL_LETTERS,
  NATURAL_PITCH_CLASSES,
  PitchClass,
  noteName,
  parseNote,
  pitchClassOf,
  preferredNoteName,
} from './notes';

export interface Scale {
  readonly id: string;
  readonly name: string;
  /** Degree labels relative to the major scale, e.g. ['1', '2', 'b3', ...]. */
  readonly degrees: readonly string[];
  /** Semitones above the root, derived from `degrees`. */
  readonly semitones: readonly number[];
}

function scale(id: string, name: string, degrees: string[]): Scale {
  return { id, name, degrees, semitones: degrees.map(degreeToSemitones) };
}

export const SCALES: readonly Scale[] = [
  scale('major', 'Major', ['1', '2', '3', '4', '5', '6', '7']),
  scale('natural-minor', 'Natural minor', ['1', '2', 'b3', '4', '5', 'b6', 'b7']),
  scale('harmonic-minor', 'Harmonic minor', ['1', '2', 'b3', '4', '5', 'b6', '7']),
  scale('melodic-minor', 'Melodic minor', ['1', '2', 'b3', '4', '5', '6', '7']),
  scale('ionian', 'Ionian', ['1', '2', '3', '4', '5', '6', '7']),
  scale('dorian', 'Dorian', ['1', '2', 'b3', '4', '5', '6', 'b7']),
  scale('phrygian', 'Phrygian', ['1', 'b2', 'b3', '4', '5', 'b6', 'b7']),
  scale('lydian', 'Lydian', ['1', '2', '3', '#4', '5', '6', '7']),
  scale('mixolydian', 'Mixolydian', ['1', '2', '3', '4', '5', '6', 'b7']),
  scale('aeolian', 'Aeolian', ['1', '2', 'b3', '4', '5', 'b6', 'b7']),
  scale('locrian', 'Locrian', ['1', 'b2', 'b3', '4', 'b5', 'b6', 'b7']),
  scale('major-pentatonic', 'Major pentatonic', ['1', '2', '3', '5', '6']),
  scale('minor-pentatonic', 'Minor pentatonic', ['1', 'b3', '4', '5', 'b7']),
  scale('blues', 'Blues', ['1', 'b3', '4', 'b5', '5', 'b7']),
];

export function getScale(id: string): Scale {
  const found = SCALES.find((s) => s.id === id);
  if (!found) throw new Error(`Unknown scale: "${id}"`);
  return found;
}

/** Spells each degree on its own letter (1->root letter, 2->next letter...). Null if a double accidental is needed. */
function spellByLetters(rootName: string, scaleDef: Scale): string[] | null {
  const rootLetter = NATURAL_LETTERS.indexOf(rootName[0] as (typeof NATURAL_LETTERS)[number]);
  const rootPc = parseNote(rootName);
  const result: string[] = [];
  for (let i = 0; i < scaleDef.degrees.length; i++) {
    const step = Number((scaleDef.degrees[i] as string).replace(/\D/g, '')) - 1;
    const letterIndex = (rootLetter + step) % 7;
    const targetPc = pitchClassOf(rootPc + (scaleDef.semitones[i] as number));
    const diff = pitchClassOf(targetPc - (NATURAL_PITCH_CLASSES[letterIndex] as number) + 6) - 6;
    if (diff < -1 || diff > 1) return null;
    result.push((NATURAL_LETTERS[letterIndex] as string) + (diff === 1 ? '#' : diff === -1 ? 'b' : ''));
  }
  return result;
}

const accidentalCount = (names: string[]) => names.filter((n) => n.length > 1).length;

/**
 * Notes of a scale, spelled correctly for the key (F major -> Bb, not A#).
 * A string root fixes the spelling ("Gb"); a pitch-class root picks the
 * enharmonic spelling with the fewest accidentals (ties go to the default).
 */
export function scaleNotes(root: string | PitchClass, scaleDef: Scale): string[] {
  if (typeof root === 'string') {
    parseNote(root); // validates
    return (
      spellByLetters(root, scaleDef) ??
      scaleDef.semitones.map((s) =>
        noteName(parseNote(root) + s, root.includes('#') ? 'sharp' : 'flat'),
      )
    );
  }
  const pc = pitchClassOf(root);
  const candidates = [
    ...new Set([preferredNoteName(pc), noteName(pc, 'sharp'), noteName(pc, 'flat')]),
  ];
  let best: string[] | null = null;
  for (const candidate of candidates) {
    const spelled = spellByLetters(candidate, scaleDef);
    if (spelled && (!best || accidentalCount(spelled) < accidentalCount(best))) best = spelled;
  }
  return best ?? scaleDef.semitones.map((s) => noteName(pc + s, 'flat'));
}

export function scalePitchClasses(root: string | PitchClass, scaleDef: Scale): PitchClass[] {
  const rootPc = typeof root === 'string' ? parseNote(root) : pitchClassOf(root);
  return scaleDef.semitones.map((s) => pitchClassOf(rootPc + s));
}
