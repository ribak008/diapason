import { ChordTone } from './chords';
import { noteAt } from './fretboard';
import { HarmonyChord, buildChord } from './harmony';
import { PitchClass, noteName, pitchClassOf, preferredNoteName } from './notes';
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

/** The root is within the first octave of the neck: 12 distinct frets (0-11), so no note repeats on a string. */
export const MAX_PRACTICE_FRET = 11;

/** Highest fret considered when looking for the bass tone. */
export const MAX_BASS_FRET = 12;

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

/** Spelling of a root: the enharmonic name whose chord needs fewer accidentals; ties keep preferredNoteName. */
export function rootNameFor(pitchClass: PitchClass, quality: PracticeQuality): string {
  const preferred = preferredNoteName(pitchClass);
  const candidates = [...new Set([preferred, noteName(pitchClass, 'sharp'), noteName(pitchClass, 'flat')])];
  const accidentals = (name: string): number =>
    buildChord(name, quality).tones.reduce((sum, tone) => sum + tone.note.length - 1, 0);
  let best = preferred;
  let bestScore = accidentals(preferred);
  for (const candidate of candidates) {
    const score = accidentals(candidate);
    if (score < bestScore) {
      best = candidate;
      bestScore = score;
    }
  }
  return best;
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
    note: rootNameFor(noteAt(stringIndex, fret).pitchClass, quality),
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
 * A prompt is playable when, for an inversion, the bass tone can sound LOWER than the prompted root
 * on another string (frets 0-12). Root position is always playable (a lower doubled root can be added).
 */
export function isPlayable(prompt: PracticePrompt): boolean {
  if (prompt.inversion === 'root') return true;
  const rootPitch = noteAt(prompt.stringIndex, prompt.fret).pitch;
  const bassPitchClass = answerFor(prompt).bass.pitchClass;
  for (let string = 0; string < STRING_COUNT; string++) {
    if (string === prompt.stringIndex) continue;
    for (let fret = 0; fret <= MAX_BASS_FRET; fret++) {
      const note = noteAt(string, fret);
      if (note.pitchClass === bassPitchClass && note.pitch < rootPitch) return true;
    }
  }
  return false;
}

/**
 * A random prompt from the enabled pools that can be played and differs from `previous`. It redraws a
 * bounded number of times, then scans the positions deterministically (keeping the drawn quality and
 * inversion), so even a constant random source yields an acceptable prompt.
 */
export function generatePrompt(
  settings: PracticeSettings,
  random: () => number,
  previous?: PracticePrompt,
): PracticePrompt {
  if (settings.qualities.length === 0 || settings.inversions.length === 0) {
    throw new Error('Practice settings need at least one chord type and one inversion');
  }
  const acceptable = (prompt: PracticePrompt): boolean =>
    isPlayable(prompt) && !(previous && samePrompt(prompt, previous));
  let prompt = draw(settings, random);
  for (let tries = 0; !acceptable(prompt) && tries < MAX_REDRAWS; tries++) {
    prompt = draw(settings, random);
  }
  if (acceptable(prompt)) return prompt;

  const positionCount = STRING_COUNT * (MAX_PRACTICE_FRET + 1);
  const start = prompt.stringIndex * (MAX_PRACTICE_FRET + 1) + prompt.fret;
  for (let offset = 1; offset < positionCount; offset++) {
    const position = (start + offset) % positionCount;
    const candidate = buildPrompt(
      Math.floor(position / (MAX_PRACTICE_FRET + 1)),
      position % (MAX_PRACTICE_FRET + 1),
      prompt.quality,
      prompt.inversion,
    );
    if (acceptable(candidate)) return candidate;
  }
  throw new Error('No playable practice prompt for these settings');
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
