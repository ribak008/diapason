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

export interface Idea extends HarmonyChord {
  readonly id: string;
  /** Numeral of the idea, e.g. "V7", "#I°7", "iv". */
  readonly label: string;
  readonly why: string;
  /** Where the chord tends to go, e.g. "I" or "ii, IV"; null means stable (stays home). */
  readonly tendsTo: string | null;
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
  readonly ideas: readonly Idea[];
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
          spellOnLetter(rootName, degreeNumber(degree) - 1, pitchClass, 2) ??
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

interface IdeaSpec {
  readonly id: string;
  readonly degree: number;
  /** Chromatic shift of the degree's note: -1 flat, 0 none, +1 sharp. */
  readonly rootShift: -1 | 0 | 1;
  readonly quality: string;
  readonly label: string;
  readonly why: string;
  readonly tendsTo: string | null;
}

const MAJOR_IDEAS: readonly IdeaSpec[] = [
  { id: 'major-1-maj7', degree: 1, rootShift: 0, quality: 'maj7', label: 'Imaj7', why: 'Adds the leading tone on top of the tonic triad: a calm, stable, jazzy home chord.', tendsTo: null },
  { id: 'major-1-6', degree: 1, rootShift: 0, quality: '6', label: 'I6', why: 'Adds the 6th: a sweet, resolved closing sound.', tendsTo: null },
  { id: 'major-1-7', degree: 1, rootShift: 0, quality: '7', label: 'I7', why: 'A flat 7th turns the tonic into the dominant of IV: bluesy colour that pulls toward IV.', tendsTo: 'IV' },
  { id: 'major-1-passing-dim7', degree: 1, rootShift: 1, quality: 'dim7', label: '#I°7', why: 'Passing diminished chord between I and ii: its notes move by step into ii.', tendsTo: 'ii' },
  { id: 'major-2-m7', degree: 2, rootShift: 0, quality: 'm7', label: 'ii7', why: 'The usual subdominant colour; ii7 -> V7 -> I is one of the most common progressions in tonal music.', tendsTo: 'V' },
  { id: 'major-2-7', degree: 2, rootShift: 0, quality: '7', label: 'II7', why: 'Secondary dominant (the V of V): its major third is a chromatic note that pulls up to the root of V.', tendsTo: 'V' },
  { id: 'major-3-m7', degree: 3, rootShift: 0, quality: 'm7', label: 'iii7', why: 'Tonic-like but softer than I; shares notes with I and V.', tendsTo: 'vi, IV' },
  { id: 'major-3-7', degree: 3, rootShift: 0, quality: '7', label: 'III7', why: 'Secondary dominant (the V of vi): its major third is a chromatic note that pulls up to the root of vi.', tendsTo: 'vi' },
  { id: 'major-4-maj7', degree: 4, rootShift: 0, quality: 'maj7', label: 'IVmaj7', why: 'Softer than a plain IV; moves away from home.', tendsTo: 'V, I' },
  { id: 'major-4-maj7-s11', degree: 4, rootShift: 0, quality: 'maj7#11', label: 'IVmaj7#11', why: 'The 11th of IV appears as #11 and is a note of the key, so it fits without clashing; a natural 11th would clash with the major third.', tendsTo: 'V, I' },
  { id: 'major-4-minor', degree: 4, rootShift: 0, quality: 'min', label: 'iv', why: 'Borrowed from the parallel minor: the flat 6th adds a bittersweet colour.', tendsTo: 'I' },
  { id: 'major-5-7', degree: 5, rootShift: 0, quality: '7', label: 'V7', why: 'The major 3rd and the flat 7th form a tritone that wants to resolve (the 3rd up to the tonic, the 7th down to the 3rd of I): the strongest pull to I.', tendsTo: 'I' },
  { id: 'major-5-sus4', degree: 5, rootShift: 0, quality: 'sus4', label: 'Vsus4', why: 'Suspends the 3rd with the 4th; keeps tension, then resolves to the plain V.', tendsTo: 'V' },
  { id: 'major-5-aug', degree: 5, rootShift: 0, quality: 'aug', label: 'Vaug', why: 'Raises the 5th a semitone, and it rises to the 3rd of I: a tense, slightly mysterious dominant.', tendsTo: 'I' },
  { id: 'major-5-9', degree: 5, rootShift: 0, quality: '9', label: 'V9', why: 'Adds the 9th for a fuller, jazzier dominant.', tendsTo: 'I' },
  { id: 'major-6-m7', degree: 6, rootShift: 0, quality: 'm7', label: 'vi7', why: 'The relative minor chord: a softer, sadder tonic substitute.', tendsTo: 'ii, IV' },
  { id: 'major-6-7', degree: 6, rootShift: 0, quality: '7', label: 'VI7', why: 'Secondary dominant (the V of ii): its major third is a chromatic note that pulls up to the root of ii.', tendsTo: 'ii' },
  { id: 'major-7-m7b5', degree: 7, rootShift: 0, quality: 'm7b5', label: 'viim7b5', why: 'Half-diminished: contains the leading tone and the tritone, so it acts like a dominant.', tendsTo: 'I, iii' },
  { id: 'major-7-dim7', degree: 7, rootShift: 0, quality: 'dim7', label: 'vii°7', why: 'Fully diminished seventh (one note is borrowed from the parallel minor): the dominant in disguise, a V7b9 without its root.', tendsTo: 'I' },
];

const MINOR_IDEAS: readonly IdeaSpec[] = [
  { id: 'minor-1-m7', degree: 1, rootShift: 0, quality: 'm7', label: 'im7', why: 'The standard minor home chord with a soft colour.', tendsTo: null },
  { id: 'minor-1-m6', degree: 1, rootShift: 0, quality: 'm6', label: 'im6', why: 'Uses the natural 6th instead of the flat 6th: a Dorian-flavoured minor tonic.', tendsTo: null },
  { id: 'minor-2-m7b5', degree: 2, rootShift: 0, quality: 'm7b5', label: 'iim7b5', why: 'The classic minor pre-dominant: ii half-diminished -> V7 -> i.', tendsTo: 'V' },
  { id: 'minor-3-maj7', degree: 3, rootShift: 0, quality: 'maj7', label: 'IIImaj7', why: 'The relative major: a brighter section inside the minor key.', tendsTo: 'VI, VII' },
  { id: 'minor-3-7', degree: 3, rootShift: 0, quality: '7', label: 'III7', why: 'Secondary dominant (the V of VI): its flat 7th pulls down to the 3rd of VI.', tendsTo: 'VI' },
  { id: 'minor-4-m7', degree: 4, rootShift: 0, quality: 'm7', label: 'ivm7', why: 'Subdominant colour; moves away from i and returns, or leads to V.', tendsTo: 'V, i' },
  { id: 'minor-4-7', degree: 4, rootShift: 0, quality: '7', label: 'IV7', why: 'A major IV with a flat 7th, borrowed from the Dorian mode (which has the natural 6th).', tendsTo: 'i' },
  { id: 'minor-5-7', degree: 5, rootShift: 0, quality: '7', label: 'V7', why: 'Raises the 7th a semitone (harmonic minor): the new leading tone pulls up to the tonic.', tendsTo: 'i' },
  { id: 'minor-5-m7', degree: 5, rootShift: 0, quality: 'm7', label: 'vm7', why: 'The natural-minor v: softer, with less pull to i because it has no leading tone.', tendsTo: 'i' },
  { id: 'minor-6-maj7', degree: 6, rootShift: 0, quality: 'maj7', label: 'VImaj7', why: 'A warm major chord inside the minor key.', tendsTo: 'V, VII' },
  { id: 'minor-7-7', degree: 7, rootShift: 0, quality: '7', label: 'VII7', why: 'The subtonic dominant: diatonic to the key, softer than V; leads to III or back to i.', tendsTo: 'III, i' },
  { id: 'minor-7-leading-dim7', degree: 7, rootShift: 1, quality: 'dim7', label: '#vii°7', why: 'Leading-tone diminished seventh: contains the raised 7th, with a strong pull to i.', tendsTo: 'i' },
];

/** Moves a spelled note by one semitone without a double accidental; falls back to a plain name. */
function shiftName(name: string, shift: -1 | 0 | 1): string {
  if (shift === 0) return name;
  if (shift === 1) {
    if (name.endsWith('b')) return name.slice(0, -1);
    if (!name.endsWith('#')) return `${name}#`;
  } else {
    if (name.endsWith('#')) return name.slice(0, -1);
    if (!name.endsWith('b')) return `${name}b`;
  }
  return preferredNoteName(parseNote(name) + shift);
}

function ideasFor(mode: KeyMode, degree: number, note: string): readonly Idea[] {
  return (mode === 'major' ? MAJOR_IDEAS : MINOR_IDEAS)
    .filter((spec) => spec.degree === degree)
    .map((spec) => ({
      ...buildChord(shiftName(note, spec.rootShift), spec.quality),
      id: spec.id,
      label: spec.label,
      why: spec.why,
      tendsTo: spec.tendsTo,
    }));
}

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
      ideas: ideasFor(mode, i + 1, note),
    };
  });
}

export interface KeyExplanation {
  readonly dominant: string;
  readonly subdominant: string;
  readonly neighbours: string;
  /** Extra note shown only for minor keys. */
  readonly minorAddition: string | null;
}

const SHARED_EXPLANATION: Pick<KeyExplanation, 'dominant' | 'subdominant'> = {
  dominant:
    'Creates tension. It contains the leading tone (the 7th of the key; in minor, the raised 7th) and, as V7, a tritone; both want to resolve to I. V -> I is usually the strongest, most final movement.',
  subdominant:
    "Moves away from home gently, without the urgency of V. IV -> I (the plagal, or 'amen', cadence) feels like a soft return; IV -> V builds toward the dominant.",
};

const NEIGHBOURS: Readonly<Record<KeyMode, string>> = {
  major:
    'Each neighbour on the circle shares six of the seven notes with the key and changes only one. V raises the 4th a semitone; IV lowers the 7th. That is why moving to them sounds natural, and why so many songs live on I, IV and V.',
  minor:
    'Each neighbour on the circle shares six of the seven notes with the key and changes only one. v raises the 6th a semitone; iv lowers the 2nd. That is why moving to them sounds natural, and why so many songs live on i, iv and v.',
};

const MINOR_ADDITION =
  'In natural minor the v chord is minor and has no leading tone, so its pull to i is weak (the same goes for VII). Raising the 7th to make a major V or V7 restores the strong resolution.';

export function explanationFor(mode: KeyMode): KeyExplanation {
  return {
    ...SHARED_EXPLANATION,
    neighbours: NEIGHBOURS[mode],
    minorAddition: mode === 'minor' ? MINOR_ADDITION : null,
  };
}
