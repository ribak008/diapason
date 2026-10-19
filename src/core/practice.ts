import { ChordTone } from './chords';
import { noteAt } from './fretboard';
import { HarmonyChord, buildChord } from './harmony';
import { pitchClassOf, preferredNoteName } from './notes';
import { STANDARD_GUITAR } from './tuning';

export type PracticeQuality = 'maj' | 'min' | 'dim' | 'aug' | 'majb5';
export type PracticeInversion = 'root' | 'first' | 'second';

export const PRACTICE_QUALITIES: readonly PracticeQuality[] = ['maj', 'min', 'dim', 'aug', 'majb5'];
export const PRACTICE_INVERSIONS: readonly PracticeInversion[] = ['root', 'first', 'second'];

export interface PracticeSettings {
  readonly qualities: readonly PracticeQuality[];
  readonly inversions: readonly PracticeInversion[];
}

export const DEFAULT_SETTINGS: PracticeSettings = {
  qualities: PRACTICE_QUALITIES,
  inversions: PRACTICE_INVERSIONS,
};

/** The root is always within the first octave of the neck. */
export const MAX_PRACTICE_FRET = 12;

const STRING_COUNT = STANDARD_GUITAR.strings.length;
const MAX_REDRAWS = 20;

export interface PracticePrompt {
  /** 1..6, guitarist convention: string 1 is the highest-pitched. */
  readonly stringNumber: number;
  /** 0..5, core convention: 0 is the lowest-pitched string (see tuning.ts). */
  readonly stringIndex: number;
  readonly openNote: string;
  readonly fret: number;
  /** Spelled root of the chord (the note on that string and fret). */
  readonly note: string;
  readonly quality: PracticeQuality;
  readonly inversion: PracticeInversion;
}

export interface PracticeAnswer {
  readonly chord: HarmonyChord;
  /** The chord tone that must be the lowest note. */
  readonly bass: ChordTone;
}

export function buildPrompt(
  stringIndex: number,
  fret: number,
  quality: PracticeQuality,
  inversion: PracticeInversion,
): PracticePrompt {
  const openPitchClass = pitchClassOf(STANDARD_GUITAR.strings[stringIndex] as number);
  return {
    stringNumber: STRING_COUNT - stringIndex,
    stringIndex,
    openNote: preferredNoteName(openPitchClass),
    fret,
    note: preferredNoteName(noteAt(stringIndex, fret).pitchClass),
    quality,
    inversion,
  };
}

const pick = <T>(items: readonly T[], random: () => number): T =>
  items[Math.min(items.length - 1, Math.floor(random() * items.length))] as T;

const samePrompt = (a: PracticePrompt, b: PracticePrompt): boolean =>
  a.stringIndex === b.stringIndex &&
  a.fret === b.fret &&
  a.quality === b.quality &&
  a.inversion === b.inversion;

function draw(settings: PracticeSettings, random: () => number): PracticePrompt {
  const stringIndex = Math.min(STRING_COUNT - 1, Math.floor(random() * STRING_COUNT));
  const fret = Math.min(MAX_PRACTICE_FRET, Math.floor(random() * (MAX_PRACTICE_FRET + 1)));
  const quality = pick(settings.qualities, random);
  const inversion = pick(settings.inversions, random);
  return buildPrompt(stringIndex, fret, quality, inversion);
}

/**
 * A random prompt from the enabled pools. Never equals `previous`: it redraws a bounded number of
 * times and then advances to the next fret, so even a constant random source cannot repeat.
 */
export function generatePrompt(
  settings: PracticeSettings,
  random: () => number,
  previous?: PracticePrompt,
): PracticePrompt {
  if (settings.qualities.length === 0 || settings.inversions.length === 0) {
    throw new Error('Practice settings need at least one chord type and one inversion');
  }
  let prompt = draw(settings, random);
  for (let tries = 0; previous && samePrompt(prompt, previous) && tries < MAX_REDRAWS; tries++) {
    prompt = draw(settings, random);
  }
  if (previous && samePrompt(prompt, previous)) {
    prompt = buildPrompt(
      prompt.stringIndex,
      (prompt.fret + 1) % (MAX_PRACTICE_FRET + 1),
      prompt.quality,
      prompt.inversion,
    );
  }
  return prompt;
}

const BASS_TONE_INDEX: Readonly<Record<PracticeInversion, number>> = {
  root: 0,
  first: 1,
  second: 2,
};

export function answerFor(prompt: PracticePrompt): PracticeAnswer {
  const chord = buildChord(prompt.note, prompt.quality);
  return { chord, bass: chord.tones[BASS_TONE_INDEX[prompt.inversion]] as ChordTone };
}
