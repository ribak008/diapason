import { ChordTone } from './chords';
import { buildChord } from './harmony';
import { PitchClass, pitchClassOf, preferredNoteName, spellOnLetter } from './notes';
import { PracticeQuality } from './practice';

export type SeventhChoice = 'none' | 'minor' | 'major' | 'diminished'; // b7, 7, bb7
export type NinthChoice = 'none' | 'flat' | 'natural' | 'sharp'; // b9, 9, #9
export type EleventhChoice = 'none' | 'natural' | 'sharp'; // 11, #11
export type ThirteenthChoice = 'none' | 'flat' | 'natural'; // b13, 13

export interface Extensions {
  readonly seventh: SeventhChoice;
  readonly ninth: NinthChoice;
  readonly eleventh: EleventhChoice;
  readonly thirteenth: ThirteenthChoice;
}

export const NO_EXTENSIONS: Extensions = {
  seventh: 'none',
  ninth: 'none',
  eleventh: 'none',
  thirteenth: 'none',
};

/** Every choice of each extension, in the order a selector lists them (`none` first). */
export const SEVENTH_CHOICES: readonly SeventhChoice[] = ['none', 'minor', 'major', 'diminished'];
export const NINTH_CHOICES: readonly NinthChoice[] = ['none', 'flat', 'natural', 'sharp'];
export const ELEVENTH_CHOICES: readonly EleventhChoice[] = ['none', 'natural', 'sharp'];
export const THIRTEENTH_CHOICES: readonly ThirteenthChoice[] = ['none', 'flat', 'natural'];

export interface ExtendedChord {
  /** Spelled root plus the base and extension symbols, e.g. "Cmaj7(9,#11)". */
  readonly name: string;
  /** Root, third, fifth, then the chosen 7th, 9th, 11th and 13th, in that order. */
  readonly tones: readonly ChordTone[];
}

export type ExtensionWarning = 'natural-11-over-major-third';

interface ExtensionSpec {
  readonly degree: string;
  readonly semitones: number;
  readonly interval: string;
}

type Chosen<T extends string> = Exclude<T, 'none'>;

const SEVENTHS: Readonly<Record<Chosen<SeventhChoice>, ExtensionSpec>> = {
  minor: { degree: 'b7', semitones: 10, interval: 'm7' },
  major: { degree: '7', semitones: 11, interval: 'M7' },
  diminished: { degree: 'bb7', semitones: 9, interval: 'dis7' },
};

const NINTHS: Readonly<Record<Chosen<NinthChoice>, ExtensionSpec>> = {
  flat: { degree: 'b9', semitones: 1, interval: 'm9' },
  natural: { degree: '9', semitones: 2, interval: 'M9' },
  sharp: { degree: '#9', semitones: 3, interval: 'aug9' },
};

const ELEVENTHS: Readonly<Record<Chosen<EleventhChoice>, ExtensionSpec>> = {
  natural: { degree: '11', semitones: 5, interval: 'J11' },
  sharp: { degree: '#11', semitones: 6, interval: 'aug11' },
};

const THIRTEENTHS: Readonly<Record<Chosen<ThirteenthChoice>, ExtensionSpec>> = {
  flat: { degree: 'b13', semitones: 8, interval: 'm13' },
  natural: { degree: '13', semitones: 9, interval: 'M13' },
};

/** Letters above the root letter: a 7th is a seventh (6 letters up), a 9th a second (1), an 11th a fourth (3), a 13th a sixth (5). */
const SEVENTH_LETTERS = 6;
const NINTH_LETTERS = 1;
const ELEVENTH_LETTERS = 3;
const THIRTEENTH_LETTERS = 5;

/** Suffix after the root for each base type and seventh choice (the first column is the base type alone). */
const BASE_SUFFIX: Readonly<Record<PracticeQuality, Readonly<Record<SeventhChoice, string>>>> = {
  maj: { none: '', minor: '7', major: 'maj7', diminished: '7(bb7)' },
  min: { none: 'm', minor: 'm7', major: 'm(maj7)', diminished: 'm(bb7)' },
  dim: { none: 'dim', minor: 'm7(b5)', major: 'dim(maj7)', diminished: 'dim7' },
  aug: { none: 'aug', minor: 'aug7', major: 'aug(maj7)', diminished: 'aug(bb7)' },
  majb5: { none: '(b5)', minor: '7(b5)', major: 'maj7(b5)', diminished: '(b5)(bb7)' },
};

function extensionTone(root: string, rootPitchClass: PitchClass, letters: number, spec: ExtensionSpec): ChordTone {
  const pitchClass = pitchClassOf(rootPitchClass + spec.semitones);
  return {
    note: spellOnLetter(root, letters, pitchClass, 2) ?? preferredNoteName(pitchClass),
    pitchClass,
    degree: spec.degree,
    interval: spec.interval,
  };
}

/** The chord name: root, base type with the seventh, then the 9th, 11th and 13th between parentheses. */
function chordName(root: string, quality: PracticeQuality, extensions: Extensions, upper: readonly ChordTone[]): string {
  const base = root + BASE_SUFFIX[quality][extensions.seventh];
  if (upper.length === 0) return base;
  const prefix = extensions.seventh === 'none' ? 'add' : '';
  return `${base}(${upper.map((tone) => prefix + tone.degree).join(',')})`;
}

/**
 * A triad of the five Practice types plus the chosen extensions. The extension tones come after the fifth in the
 * order 7th, 9th, 11th, 13th and are spelled by letter from the root (a 9th is a second above the root letter, an
 * 11th a fourth, a 13th a sixth), so double accidentals can appear. A pitch class may repeat (`#9` over a minor
 * third, `#11` over a flat fifth, `b13` over a sharp fifth, `bb7` with `13`); each tone keeps its own spelling.
 */
export function buildExtendedChord(root: string, quality: PracticeQuality, extensions: Extensions): ExtendedChord {
  const triad = buildChord(root, quality);
  const seventh = extensions.seventh === 'none' ? [] : [SEVENTHS[extensions.seventh]];
  const ninth = extensions.ninth === 'none' ? [] : [NINTHS[extensions.ninth]];
  const eleventh = extensions.eleventh === 'none' ? [] : [ELEVENTHS[extensions.eleventh]];
  const thirteenth = extensions.thirteenth === 'none' ? [] : [THIRTEENTHS[extensions.thirteenth]];
  const make = (specs: readonly ExtensionSpec[], letters: number): ChordTone[] =>
    specs.map((spec) => extensionTone(root, triad.rootPitchClass, letters, spec));
  const upper = [
    ...make(ninth, NINTH_LETTERS),
    ...make(eleventh, ELEVENTH_LETTERS),
    ...make(thirteenth, THIRTEENTH_LETTERS),
  ];
  return {
    name: chordName(root, quality, extensions, upper),
    tones: [...triad.tones, ...make(seventh, SEVENTH_LETTERS), ...upper],
  };
}

const MAJOR_THIRD_QUALITIES: readonly PracticeQuality[] = ['maj', 'aug', 'majb5'];

/** Clashes of the chosen extensions with the base type; empty when nothing clashes. */
export function extensionWarnings(quality: PracticeQuality, extensions: Extensions): readonly ExtensionWarning[] {
  return extensions.eleventh === 'natural' && MAJOR_THIRD_QUALITIES.includes(quality)
    ? ['natural-11-over-major-third']
    : [];
}

/** The tones with one entry per pitch class (the first one wins), so a fretboard draws one dot per position. */
export function distinctPitchTones(tones: readonly ChordTone[]): readonly ChordTone[] {
  return tones.filter((tone, index) => tones.findIndex((other) => other.pitchClass === tone.pitchClass) === index);
}
