import { ChordTone } from './chords';
import { FretPosition, noteAt } from './fretboard';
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

/** Highest fret considered for any note of a voicing. */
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

/** Widest hand position accepted for a triad: the highest fret minus the lowest (an open string counts as fret 0), i.e. 5 frets counted inclusively. */
export const MAX_TRIAD_SPAN = 4;

/** Tone indexes (into `chord.tones` = [root, third, fifth]) from the lowest string to the highest, per inversion. */
const VOICING_ORDER: Readonly<Record<PracticeInversion, readonly number[]>> = {
  root: [0, 1, 2],
  first: [1, 2, 0],
  second: [2, 0, 1],
};

interface VoicingCandidate {
  readonly frets: readonly number[];
  readonly span: number;
  readonly highest: number;
  readonly lowest: number;
}

/** Smaller span wins; ties go to the lower highest fret, then the lower lowest fret. */
function isBetter(candidate: VoicingCandidate, best: VoicingCandidate): boolean {
  if (candidate.span !== best.span) return candidate.span < best.span;
  if (candidate.highest !== best.highest) return candidate.highest < best.highest;
  return candidate.lowest < best.lowest;
}

/**
 * The closed triad on three adjacent strings that matches the prompt: the prompted root stays where it is and
 * the other two tones go on the neighbouring strings so that the bass tone of the inversion is the lowest note.
 * A combination is valid when the pitch rises from string to string and its span is at most MAX_TRIAD_SPAN.
 * Positions are ordered from the lowest string to the highest. `undefined` when the string set does not fit on
 * the neck or no combination within frets 0-12 is valid.
 */
export function triadVoicing(prompt: PracticePrompt): readonly FretPosition[] | undefined {
  const order = VOICING_ORDER[prompt.inversion];
  const tones = answerFor(prompt).chord.tones;
  const rootSlot = order.indexOf(0);
  const lowestString = prompt.stringIndex - rootSlot;
  if (lowestString < 0 || lowestString + order.length > STRING_COUNT) return undefined;

  const fretsPerSlot = order.map((toneIndex, slot): number[] => {
    if (slot === rootSlot) return [prompt.fret];
    const pitchClass = (tones[toneIndex] as ChordTone).pitchClass;
    const frets: number[] = [];
    for (let fret = 0; fret <= MAX_BASS_FRET; fret++) {
      if (noteAt(lowestString + slot, fret).pitchClass === pitchClass) frets.push(fret);
    }
    return frets;
  });

  let best: VoicingCandidate | undefined;
  for (const low of fretsPerSlot[0] as number[]) {
    for (const middle of fretsPerSlot[1] as number[]) {
      for (const high of fretsPerSlot[2] as number[]) {
        const frets = [low, middle, high];
        const pitches = frets.map((fret, slot) => noteAt(lowestString + slot, fret).pitch);
        if (!pitches.every((pitch, slot) => slot === 0 || pitch > (pitches[slot - 1] as number))) continue;
        const highest = Math.max(...frets);
        const lowest = Math.min(...frets);
        if (highest - lowest > MAX_TRIAD_SPAN) continue;
        const candidate = { frets, span: highest - lowest, highest, lowest };
        if (!best || isBetter(candidate, best)) best = candidate;
      }
    }
  }
  return best?.frets.map((fret, slot) => ({ string: lowestString + slot, fret }));
}

/** A prompt is playable when a closed triad on three adjacent strings matches it (see `triadVoicing`). */
export function isPlayable(prompt: PracticePrompt): boolean {
  return triadVoicing(prompt) !== undefined;
}

/**
 * A random prompt from the enabled pools that has a triad voicing and differs from `previous`. It redraws a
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
