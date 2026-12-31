import { ChordTone } from './chords';
import { FretPosition, noteAt } from './fretboard';
import { HarmonyChord, buildChord } from './harmony';
import { PitchClass, noteName, pitchClassOf, preferredNoteName } from './notes';
import { STANDARD_GUITAR } from './tuning';

export type PracticeQuality = 'maj' | 'min' | 'dim' | 'aug' | 'majb5';
export type PracticeInversion = 'root' | 'first' | 'second';

export const PRACTICE_QUALITIES: readonly PracticeQuality[] = ['maj', 'min', 'dim', 'aug', 'majb5'];
export const PRACTICE_INVERSIONS: readonly PracticeInversion[] = ['root', 'first', 'second'];

/** Lowest core string index of each adjacent-string set: 0 = strings 6-5-4, 1 = 5-4-3, 2 = 4-3-2, 3 = 3-2-1. */
export const TRIAD_STRING_SETS: readonly number[] = [0, 1, 2, 3];

/** Closed: the three notes as close as possible. Open: the middle note of the closed triad raised an octave. */
export type TriadLayout = 'closed' | 'open';
export const TRIAD_LAYOUTS: readonly TriadLayout[] = ['closed', 'open'];

/** Three core string indexes, lowest string first. */
export type StringTriple = readonly [number, number, number];

/** The sets that skip exactly one string: 6-5-3, 6-4-3, 6-4-2, 5-4-2, 5-3-2, 5-3-1, 4-3-1 and 4-2-1. */
export const OPEN_TRIAD_STRING_SETS: readonly StringTriple[] = [
  [0, 1, 3],
  [0, 2, 3],
  [0, 2, 4],
  [1, 2, 4],
  [1, 3, 4],
  [1, 3, 5],
  [2, 3, 5],
  [2, 4, 5],
];

export interface PracticeSettings {
  readonly qualities: readonly PracticeQuality[];
  readonly inversions: readonly PracticeInversion[];
  /** Enabled sets of the closed layout: the lowest core string index of each, values from TRIAD_STRING_SETS. */
  readonly stringSets: readonly number[];
  readonly layouts: readonly TriadLayout[];
  /** Enabled sets of the open layout, values from OPEN_TRIAD_STRING_SETS. */
  readonly openStringSets: readonly StringTriple[];
}

export const DEFAULT_SETTINGS: PracticeSettings = {
  qualities: PRACTICE_QUALITIES,
  inversions: PRACTICE_INVERSIONS,
  stringSets: TRIAD_STRING_SETS,
  layouts: ['closed'],
  openStringSets: OPEN_TRIAD_STRING_SETS,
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
  readonly layout: TriadLayout;
  /** The strings of the triad. For a closed prompt that is not playable they can fall off the neck. */
  readonly strings: StringTriple;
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

function promptOn(
  stringIndex: number,
  fret: number,
  quality: PracticeQuality,
  inversion: PracticeInversion,
  layout: TriadLayout,
  strings: StringTriple,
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
    layout,
    strings,
  };
}

/** A closed prompt: the root's string and the inversion decide the three adjacent strings. */
export function buildPrompt(
  stringIndex: number,
  fret: number,
  quality: PracticeQuality,
  inversion: PracticeInversion,
): PracticePrompt {
  const lowestString = stringIndex - rootSlotOf('closed', inversion);
  return promptOn(stringIndex, fret, quality, inversion, 'closed', adjacentStrings(lowestString));
}

/** An open prompt on one of OPEN_TRIAD_STRING_SETS: the inversion decides which of its strings holds the root. */
export function buildOpenPrompt(
  strings: StringTriple,
  rootFret: number,
  quality: PracticeQuality,
  inversion: PracticeInversion,
): PracticePrompt {
  const stringIndex = strings[rootSlotOf('open', inversion)] as number;
  return promptOn(stringIndex, rootFret, quality, inversion, 'open', strings);
}

const pick = <T>(items: readonly T[], random: () => number): T =>
  items[Math.min(items.length - 1, Math.floor(random() * items.length))] as T;

const samePrompt = (a: PracticePrompt, b: PracticePrompt): boolean =>
  a.stringIndex === b.stringIndex &&
  a.fret === b.fret &&
  a.quality === b.quality &&
  a.inversion === b.inversion &&
  a.layout === b.layout &&
  sameStrings(a.strings, b.strings);

function draw(settings: PracticeSettings, random: () => number): PracticePrompt {
  const stringIndex = Math.min(STRING_COUNT - 1, Math.floor(random() * STRING_COUNT));
  const fret = Math.min(MAX_PRACTICE_FRET, Math.floor(random() * (MAX_PRACTICE_FRET + 1)));
  const quality = pick(settings.qualities, random);
  const inversion = pick(settings.inversions, random);
  return buildPrompt(stringIndex, fret, quality, inversion);
}

/** Widest hand position accepted for a closed triad: the highest fret minus the lowest (an open string counts as fret 0), i.e. 5 frets counted inclusively. */
export const MAX_TRIAD_SPAN = 4;
/** The same for an open triad (6 frets inclusive): with less, 5-3-2 has no major root position. */
export const MAX_OPEN_TRIAD_SPAN = 5;

const MAX_SPAN: Readonly<Record<TriadLayout, number>> = { closed: MAX_TRIAD_SPAN, open: MAX_OPEN_TRIAD_SPAN };

/** Tone indexes (into `chord.tones` = [root, third, fifth]) from the lowest string to the highest, per layout and inversion. */
const VOICING_ORDER: Readonly<Record<TriadLayout, Readonly<Record<PracticeInversion, readonly number[]>>>> = {
  closed: { root: [0, 1, 2], first: [1, 2, 0], second: [2, 0, 1] },
  open: { root: [0, 2, 1], first: [1, 0, 2], second: [2, 1, 0] },
};

/** Position of the root among the three strings, lowest string first. */
const rootSlotOf = (layout: TriadLayout, inversion: PracticeInversion): number =>
  VOICING_ORDER[layout][inversion].indexOf(0);

const adjacentStrings = (lowestString: number): StringTriple => [lowestString, lowestString + 1, lowestString + 2];

const sameStrings = (a: StringTriple, b: StringTriple): boolean => a.every((string, slot) => string === b[slot]);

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
 * Every way to play three pitch classes on `strings`, one per string. `pitchClasses` holds the required pitch class of each
 * string slot (lowest string first), frets run from 0 to `maxFret`, and `fixed` pins one slot to one fret.
 * A combination is valid when the pitch rises from string to string and its span is at most `maxSpan`.
 * Enumeration order: fret of the lowest string, then the middle one, then the highest one, each ascending.
 */
function triadCombinations(
  pitchClasses: readonly PitchClass[],
  strings: StringTriple,
  maxFret: number,
  maxSpan: number,
  fixed?: { readonly slot: number; readonly fret: number },
): VoicingCandidate[] {
  const fretsPerSlot = pitchClasses.map((pitchClass, slot): number[] => {
    if (fixed && slot === fixed.slot) return [fixed.fret];
    const frets: number[] = [];
    for (let fret = 0; fret <= maxFret; fret++) {
      if (noteAt(strings[slot] as number, fret).pitchClass === pitchClass) frets.push(fret);
    }
    return frets;
  });

  const combinations: VoicingCandidate[] = [];
  for (const low of fretsPerSlot[0] as number[]) {
    for (const middle of fretsPerSlot[1] as number[]) {
      for (const high of fretsPerSlot[2] as number[]) {
        const frets = [low, middle, high];
        const pitches = frets.map((fret, slot) => noteAt(strings[slot] as number, fret).pitch);
        if (!pitches.every((pitch, slot) => slot === 0 || pitch > (pitches[slot - 1] as number))) continue;
        const highest = Math.max(...frets);
        const lowest = Math.min(...frets);
        if (highest - lowest > maxSpan) continue;
        combinations.push({ frets, span: highest - lowest, highest, lowest });
      }
    }
  }
  return combinations;
}

/**
 * The triad on the prompt's strings, in its layout, that matches the prompt: the prompted root stays where it is and
 * the other two tones go on the other strings so that the bass tone of the inversion is the lowest note.
 * Of the valid combinations (see triadCombinations) the best one wins. Positions are ordered from the lowest
 * string to the highest. `undefined` when the string set does not fit on the neck or no combination within
 * frets 0-12 is valid.
 */
export function triadVoicing(prompt: PracticePrompt): readonly FretPosition[] | undefined {
  const { layout, strings } = prompt;
  if (strings.some((string) => string < 0 || string >= STRING_COUNT)) return undefined;
  const order = VOICING_ORDER[layout][prompt.inversion];
  const tones = answerFor(prompt).chord.tones;

  const pitchClasses = order.map((toneIndex) => (tones[toneIndex] as ChordTone).pitchClass);
  const fixed = { slot: rootSlotOf(layout, prompt.inversion), fret: prompt.fret };
  let best: VoicingCandidate | undefined;
  for (const candidate of triadCombinations(pitchClasses, strings, MAX_BASS_FRET, MAX_SPAN[layout], fixed)) {
    if (!best || isBetter(candidate, best)) best = candidate;
  }
  return best?.frets.map((fret, slot) => ({ string: strings[slot] as number, fret }));
}

export interface TriadShape {
  readonly inversion: PracticeInversion;
  /** Three core positions, lowest string first. */
  readonly positions: readonly FretPosition[];
  /** The chord tone on each position, same order. */
  readonly tones: readonly ChordTone[];
}

/** The one ordering rule of triad shapes: lowest fret first, then highest fret, then the frets of the lowest and the middle string. */
export function compareTriadShapes(a: TriadShape, b: TriadShape): number {
  const frets = (shape: TriadShape) => shape.positions.map((position) => position.fret);
  const [aFrets, bFrets] = [frets(a), frets(b)];
  return (
    Math.min(...aFrets) - Math.min(...bFrets) ||
    Math.max(...aFrets) - Math.max(...bFrets) ||
    (aFrets[0] as number) - (bFrets[0] as number) ||
    (aFrets[1] as number) - (bFrets[1] as number)
  );
}

/** Every shape of a chord on three strings, in PRACTICE_INVERSIONS order, then by compareTriadShapes. */
function layoutShapes(
  chord: HarmonyChord,
  layout: TriadLayout,
  strings: StringTriple,
  fretCount: 12 | 24,
): readonly TriadShape[] {
  return PRACTICE_INVERSIONS.flatMap((inversion) => {
    const tones = VOICING_ORDER[layout][inversion].map((toneIndex) => chord.tones[toneIndex] as ChordTone);
    const pitchClasses = tones.map((tone) => tone.pitchClass);
    return triadCombinations(pitchClasses, strings, fretCount, MAX_SPAN[layout])
      .map(
        (candidate): TriadShape => ({
          inversion,
          positions: candidate.frets.map((fret, slot) => ({ string: strings[slot] as number, fret })),
          tones,
        }),
      )
      .sort(compareTriadShapes);
  });
}

/**
 * Every closed triad of a triad chord (`chord.tones` = root, third, fifth) on one set of three adjacent strings
 * (`lowestString` 0-3), for the three inversions in PRACTICE_INVERSIONS order, each inversion ordered by
 * `compareTriadShapes`. Frets run from 0 to `fretCount`. The tones keep the chord's own spelling. An inversion
 * without any shape contributes nothing; a `lowestString` outside TRIAD_STRING_SETS gives an empty array.
 */
export function chordTriadShapes(
  chord: HarmonyChord,
  lowestString: number,
  fretCount: 12 | 24,
): readonly TriadShape[] {
  if (!TRIAD_STRING_SETS.includes(lowestString)) return [];
  return layoutShapes(chord, 'closed', adjacentStrings(lowestString), fretCount);
}

/** `chordTriadShapes` for a chord spelled like Practice does (see `rootNameFor`). */
export function triadShapes(
  rootPitchClass: PitchClass,
  quality: PracticeQuality,
  lowestString: number,
  fretCount: 12 | 24,
): readonly TriadShape[] {
  return chordTriadShapes(buildChord(rootNameFor(rootPitchClass, quality), quality), lowestString, fretCount);
}

/**
 * The open shapes of a chord on one of OPEN_TRIAD_STRING_SETS (any other strings give an empty array), spelled
 * and ordered like `triadShapes`.
 */
export function openTriadShapes(
  rootPitchClass: PitchClass,
  quality: PracticeQuality,
  strings: StringTriple,
  fretCount: 12 | 24,
): readonly TriadShape[] {
  if (!OPEN_TRIAD_STRING_SETS.some((set) => sameStrings(set, strings))) return [];
  return layoutShapes(buildChord(rootNameFor(rootPitchClass, quality), quality), 'open', strings, fretCount);
}

/** A prompt is playable when a triad on its strings matches it (see `triadVoicing`). */
export function isPlayable(prompt: PracticePrompt): boolean {
  return triadVoicing(prompt) !== undefined;
}

/** The string set of a closed prompt: the lowest core string index of its voicing. `undefined` when the prompt has no voicing. */
export function promptStringSet(prompt: PracticePrompt): number | undefined {
  return triadVoicing(prompt)?.[0]?.string;
}

/**
 * A random closed prompt from the enabled pools that has a triad voicing on an enabled string set and differs from
 * `previous`. It redraws a bounded number of times, then scans the positions deterministically (keeping
 * the drawn quality and inversion), so even a constant random source yields an acceptable prompt.
 */
function generateClosedPrompt(
  settings: PracticeSettings,
  random: () => number,
  previous?: PracticePrompt,
): PracticePrompt {
  const acceptable = (prompt: PracticePrompt): boolean => {
    const stringSet = promptStringSet(prompt);
    return (
      stringSet !== undefined &&
      settings.stringSets.includes(stringSet) &&
      !(previous && samePrompt(prompt, previous))
    );
  };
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

/** The playable open prompts of the settings, one at a time: the full list is slow to build. */
function* openPrompts(settings: PracticeSettings): Generator<PracticePrompt> {
  for (const strings of settings.openStringSets) {
    for (const quality of settings.qualities) {
      for (const inversion of settings.inversions) {
        for (let fret = 0; fret <= MAX_PRACTICE_FRET; fret++) {
          const prompt = buildOpenPrompt(strings, fret, quality, inversion);
          if (isPlayable(prompt)) yield prompt;
        }
      }
    }
  }
}

/** A random playable open prompt that differs from `previous`: a few draws, then a pick from the full list. */
function generateOpenPrompt(
  settings: PracticeSettings,
  random: () => number,
  previous?: PracticePrompt,
): PracticePrompt {
  const isNew = (prompt: PracticePrompt): boolean => !(previous && samePrompt(prompt, previous));
  for (let tries = 0; tries <= MAX_REDRAWS; tries++) {
    const strings = pick(settings.openStringSets, random);
    const quality = pick(settings.qualities, random);
    const inversion = pick(settings.inversions, random);
    const fret = Math.min(MAX_PRACTICE_FRET, Math.floor(random() * (MAX_PRACTICE_FRET + 1)));
    const prompt = buildOpenPrompt(strings, fret, quality, inversion);
    if (isPlayable(prompt) && isNew(prompt)) return prompt;
  }
  return pick([...openPrompts(settings)].filter(isNew), random);
}

/** The enabled layouts that can give a prompt: a few open settings have no shape at all. */
function playableLayouts(settings: PracticeSettings): readonly TriadLayout[] {
  if (settings.qualities.length === 0 || settings.inversions.length === 0) return [];
  return settings.layouts.filter((layout) =>
    layout === 'closed' ? settings.stringSets.length > 0 : !openPrompts(settings).next().done,
  );
}

/** Whether `generatePrompt` can give a prompt for these settings. */
export function hasPlayablePrompt(settings: PracticeSettings): boolean {
  return playableLayouts(settings).length > 0;
}

/**
 * A random playable prompt for the settings that differs from `previous`. The layout is drawn only when both
 * can give a prompt. Throws when none can (see `hasPlayablePrompt`).
 */
export function generatePrompt(
  settings: PracticeSettings,
  random: () => number,
  previous?: PracticePrompt,
): PracticePrompt {
  const layouts = playableLayouts(settings);
  if (layouts.length === 0) throw new Error('No playable practice prompt for these settings');
  const layout = layouts.length === 1 ? layouts[0] : pick(layouts, random);
  return layout === 'open'
    ? generateOpenPrompt(settings, random, previous)
    : generateClosedPrompt(settings, random, previous);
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

export interface AnswerCheck {
  readonly correct: boolean;
}

const positionKey = ({ string, fret }: FretPosition): string => `${string}:${fret}`;

/**
 * Checks the three positions the owner clicked. The answer is correct when the clicks are exactly the positions of
 * one shape of the prompt's layout and inversion on the prompt's strings (see `triadShapes`, `openTriadShapes`).
 * The zone of the neck is free: any such shape within `fretCount` frets counts, for example the octave copy.
 * Click order does not matter; fewer or more than three clicks, or a repeated position, are never correct.
 */
export function checkAnswer(
  prompt: PracticePrompt,
  clicks: readonly FretPosition[],
  fretCount: 12 | 24,
): AnswerCheck {
  const clicked = new Set(clicks.map(positionKey));
  if (clicks.length !== 3 || clicked.size !== 3) return { correct: false };
  const rootPitchClass = noteAt(prompt.stringIndex, prompt.fret).pitchClass;
  const shapes =
    prompt.layout === 'open'
      ? openTriadShapes(rootPitchClass, prompt.quality, prompt.strings, fretCount)
      : triadShapes(rootPitchClass, prompt.quality, prompt.strings[0], fretCount);
  const correct = shapes.some(
    (shape) => shape.inversion === prompt.inversion && shape.positions.every((p) => clicked.has(positionKey(p))),
  );
  return { correct };
}
