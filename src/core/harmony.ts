import { CHORD_TEMPLATES, ChordTone } from './chords';
import { intervalFromDegree } from './intervals';
import { KeyMode, getKey } from './keys';
import { PitchClass, parseNote, pitchClassOf, preferredNoteName, spellOnLetter } from './notes';

export type HarmonicFunction = 'tonic' | 'subdominant' | 'dominant';

export interface HarmonyChord {
  /** Spelled root plus the quality symbol, e.g. "G7". */
  readonly name: string;
  readonly quality: string;
  readonly root: string;
  readonly rootPitchClass: PitchClass;
  /** Ordered by degree number: 1, 3, 5, 7, 9, 11. */
  readonly tones: readonly ChordTone[];
}

export interface DegreeInfo {
  readonly degree: number;
  readonly numeral: string;
  readonly note: string;
  /** Interval from the tonic, e.g. "M3" or "m3". */
  readonly interval: string;
  readonly function: HarmonicFunction;
  readonly triad: HarmonyChord;
  readonly seventh: HarmonyChord;
}

interface Quality {
  readonly symbol: string;
  readonly intervals: readonly number[];
  readonly degrees: readonly string[];
}

/**
 * Chord qualities usable here: every detector template, plus `maj7#11`, which lives only in this
 * module so chord detection stays unchanged.
 */
const QUALITIES: Readonly<Record<string, Quality>> = {
  ...Object.fromEntries(
    CHORD_TEMPLATES.map((t) => [
      t.id,
      { symbol: t.symbol, intervals: t.intervals, degrees: t.degrees },
    ]),
  ),
  'maj7#11': {
    symbol: 'maj7#11',
    intervals: [0, 4, 7, 11, 18],
    degrees: ['1', '3', '5', '7', '#11'],
  },
};

const degreeNumber = (degree: string): number => Number(degree.replace(/\D/g, ''));

/** Builds a chord on a spelled root; tones are spelled from the root and ordered by degree number. */
export function buildChord(rootName: string, quality: string): HarmonyChord {
  const spec = QUALITIES[quality];
  if (!spec) throw new Error(`Unknown chord quality: "${quality}"`);
  const rootPitchClass = parseNote(rootName);
  const tones = spec.intervals
    .map((semitones, i): ChordTone => {
      const degree = spec.degrees[i] as string;
      const pitchClass = pitchClassOf(rootPitchClass + semitones);
      return {
        note:
          spellOnLetter(rootName, degreeNumber(degree) - 1, pitchClass) ??
          preferredNoteName(pitchClass),
        pitchClass,
        degree,
        interval: intervalFromDegree(degree),
      };
    })
    .sort((a, b) => degreeNumber(a.degree) - degreeNumber(b.degree));
  return { name: rootName + spec.symbol, quality, root: rootName, rootPitchClass, tones };
}

const TRIAD_QUALITIES = ['maj', 'min', 'dim', 'aug'] as const;
const SEVENTH_QUALITIES = ['maj7', 'm7', '7', 'm7b5', 'dim7'] as const;

/** The quality whose intervals match the stacked notes exactly. */
function qualityOf(
  rootPc: PitchClass,
  pitchClasses: readonly PitchClass[],
  candidates: readonly string[],
): string {
  const observed = new Set(pitchClasses.map((pc) => pitchClassOf(pc - rootPc)));
  const found = candidates.find((id) => {
    const intervals = (QUALITIES[id] as Quality).intervals;
    return intervals.length === observed.size && intervals.every((i) => observed.has(i));
  });
  if (!found) throw new Error('No chord quality matches the stacked thirds');
  return found;
}

const MAJOR_NUMERALS = ['I', 'ii', 'iii', 'IV', 'V', 'vi', 'vii°'] as const;
const MINOR_NUMERALS = ['i', 'ii°', 'III', 'iv', 'v', 'VI', 'VII'] as const;
const MAJOR_DEGREE_LABELS = ['1', '2', '3', '4', '5', '6', '7'] as const;
const MINOR_DEGREE_LABELS = ['1', '2', 'b3', '4', '5', 'b6', 'b7'] as const;
const FUNCTIONS: readonly HarmonicFunction[] = [
  'tonic',
  'subdominant',
  'tonic',
  'subdominant',
  'dominant',
  'tonic',
  'dominant',
];

export function getDegrees(position: number, mode: KeyMode): readonly DegreeInfo[] {
  const key = getKey(position, mode); // throws on an invalid position
  const numerals = mode === 'major' ? MAJOR_NUMERALS : MINOR_NUMERALS;
  const labels = mode === 'major' ? MAJOR_DEGREE_LABELS : MINOR_DEGREE_LABELS;
  const pitchClasses = key.notes.map(parseNote);
  return key.notes.map((note, i): DegreeInfo => {
    const stack = (offsets: readonly number[]) =>
      offsets.map((offset) => pitchClasses[(i + offset) % 7] as PitchClass);
    const rootPc = pitchClasses[i] as PitchClass;
    return {
      degree: i + 1,
      numeral: numerals[i] as string,
      note,
      interval: intervalFromDegree(labels[i] as string),
      function: FUNCTIONS[i] as HarmonicFunction,
      triad: buildChord(note, qualityOf(rootPc, stack([0, 2, 4]), TRIAD_QUALITIES)),
      seventh: buildChord(note, qualityOf(rootPc, stack([0, 2, 4, 6]), SEVENTH_QUALITIES)),
    };
  });
}
