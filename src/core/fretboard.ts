import { PitchClass, pitchClassOf } from './notes';
import { STANDARD_GUITAR, Tuning } from './tuning';

export const MAX_FRET = 24;

export interface FretNote {
  readonly pitchClass: PitchClass;
  /** Absolute pitch as a MIDI number. */
  readonly pitch: number;
}

export interface FretPosition {
  /** 0 = lowest string (see tuning.ts). */
  readonly string: number;
  readonly fret: number;
}

export function noteAt(string: number, fret: number, tuning: Tuning = STANDARD_GUITAR): FretNote {
  if (!Number.isInteger(string) || string < 0 || string >= tuning.strings.length) {
    throw new Error(`Invalid string index: ${string}`);
  }
  if (!Number.isInteger(fret) || fret < 0 || fret > MAX_FRET) {
    throw new Error(`Invalid fret: ${fret}`);
  }
  const pitch = (tuning.strings[string] as number) + fret;
  return { pitchClass: pitchClassOf(pitch), pitch };
}

/** All positions of a pitch class, ordered by string then fret. */
export function positions(
  pitchClass: PitchClass,
  fretCount: 12 | 24,
  tuning: Tuning = STANDARD_GUITAR,
): FretPosition[] {
  if (fretCount !== 12 && fretCount !== 24) throw new Error(`Invalid fret count: ${fretCount}`);
  const target = pitchClassOf(pitchClass);
  const result: FretPosition[] = [];
  for (let string = 0; string < tuning.strings.length; string++) {
    for (let fret = 0; fret <= fretCount; fret++) {
      if (noteAt(string, fret, tuning).pitchClass === target) result.push({ string, fret });
    }
  }
  return result;
}
