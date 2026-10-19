import { noteAt } from './fretboard';
import { intervalFromDegree } from './intervals';
import { PitchClass, pitchClassOf, preferredNoteName, spellOnLetter } from './notes';
import { STANDARD_GUITAR, Tuning } from './tuning';

/**
 * One entry per string, in tuning order (index 0 = lowest string, see tuning.ts).
 * `null` = muted, `0` = open, otherwise the fret number.
 */
export type Voicing = ReadonlyArray<number | null>;

export type Inversion = 'root' | 'first' | 'second' | 'third' | 'other';

export interface ChordTone {
  readonly note: string;
  readonly pitchClass: PitchClass;
  /** Degree label relative to the candidate root, e.g. "b3". */
  readonly degree: string;
  /** Interval name relative to the candidate root, e.g. "m3". */
  readonly interval: string;
}

export interface ChordCandidate {
  /** Display name, e.g. "Cmaj7" or "G/B". */
  readonly name: string;
  readonly root: PitchClass;
  /** Template id, e.g. "maj", "m7b5". */
  readonly quality: string;
  readonly bass: PitchClass;
  /** Higher is better; candidates are returned best first. */
  readonly score: number;
  /** Which chord tone is in the bass. */
  readonly inversion: Inversion;
  /** Sounding chord tones, lowest pitch first. */
  readonly tones: readonly ChordTone[];
}

interface ChordTemplate {
  readonly id: string;
  readonly symbol: string;
  /** Semitones above the root. */
  readonly intervals: readonly number[];
  /** Spelled degree label for each entry of `intervals`, same order. */
  readonly degrees: readonly string[];
}

export const CHORD_TEMPLATES: readonly ChordTemplate[] = [
  { id: 'maj', symbol: '', intervals: [0, 4, 7], degrees: ['1', '3', '5'] },
  { id: 'min', symbol: 'm', intervals: [0, 3, 7], degrees: ['1', 'b3', '5'] },
  { id: 'dim', symbol: 'dim', intervals: [0, 3, 6], degrees: ['1', 'b3', 'b5'] },
  { id: 'aug', symbol: 'aug', intervals: [0, 4, 8], degrees: ['1', '3', '#5'] },
  { id: 'sus2', symbol: 'sus2', intervals: [0, 2, 7], degrees: ['1', '2', '5'] },
  { id: 'sus4', symbol: 'sus4', intervals: [0, 5, 7], degrees: ['1', '4', '5'] },
  { id: '5', symbol: '5', intervals: [0, 7], degrees: ['1', '5'] },
  { id: '6', symbol: '6', intervals: [0, 4, 7, 9], degrees: ['1', '3', '5', '6'] },
  { id: 'm6', symbol: 'm6', intervals: [0, 3, 7, 9], degrees: ['1', 'b3', '5', '6'] },
  { id: '7', symbol: '7', intervals: [0, 4, 7, 10], degrees: ['1', '3', '5', 'b7'] },
  { id: 'maj7', symbol: 'maj7', intervals: [0, 4, 7, 11], degrees: ['1', '3', '5', '7'] },
  { id: 'm7', symbol: 'm7', intervals: [0, 3, 7, 10], degrees: ['1', 'b3', '5', 'b7'] },
  { id: 'm7b5', symbol: 'm7b5', intervals: [0, 3, 6, 10], degrees: ['1', 'b3', 'b5', 'b7'] },
  { id: 'dim7', symbol: 'dim7', intervals: [0, 3, 6, 9], degrees: ['1', 'b3', 'b5', 'bb7'] },
  { id: 'add9', symbol: 'add9', intervals: [0, 2, 4, 7], degrees: ['1', '9', '3', '5'] },
  { id: '9', symbol: '9', intervals: [0, 2, 4, 7, 10], degrees: ['1', '9', '3', '5', 'b7'] },
];

const BASE_SCORE = 100;
const SLASH_PENALTY = 20;
const MISSING_FIFTH_PENALTY = 25;

function validate(voicing: Voicing, tuning: Tuning): void {
  if (voicing.length !== tuning.strings.length) {
    throw new Error(`Voicing must have ${tuning.strings.length} entries, got ${voicing.length}`);
  }
  for (const fret of voicing) {
    if (fret !== null && (!Number.isInteger(fret) || fret < 0 || fret > 24)) {
      throw new Error(`Invalid fret in voicing: ${fret}`);
    }
  }
}

/** Absolute pitches (MIDI numbers) of the sounding strings, in string order. */
export function voicingPitches(voicing: Voicing, tuning: Tuning = STANDARD_GUITAR): number[] {
  validate(voicing, tuning);
  const pitches: number[] = [];
  voicing.forEach((fret, string) => {
    if (fret !== null) pitches.push(noteAt(string, fret, tuning).pitch);
  });
  return pitches;
}

/** Whether the observed interval set matches the template; `missingFifth` when only the fifth is absent. */
function matchTemplate(
  observed: ReadonlySet<number>,
  template: ChordTemplate,
): { missingFifth: boolean } | null {
  const required = new Set(template.intervals);
  const exact = observed.size === required.size && [...observed].every((i) => required.has(i));
  if (exact) return { missingFifth: false };
  // A fifth may be omitted only from chords with 4+ tones (it carries no identity there).
  if (template.intervals.length >= 4 && required.has(7)) {
    required.delete(7);
    if (observed.size === required.size && [...observed].every((i) => required.has(i))) {
      return { missingFifth: true };
    }
  }
  return null;
}

function inversionOf(bassDegree: string): Inversion {
  if (bassDegree === '1') return 'root';
  if (bassDegree === '3' || bassDegree === 'b3') return 'first';
  if (bassDegree === '5' || bassDegree === 'b5' || bassDegree === '#5') return 'second';
  if (bassDegree === '7' || bassDegree === 'b7' || bassDegree === 'bb7') return 'third';
  return 'other';
}

/** Tones for one reading; `ordered` holds the distinct sounding pitch classes, lowest pitch first. */
function buildTones(
  root: PitchClass,
  template: ChordTemplate,
  ordered: readonly PitchClass[],
): ChordTone[] {
  return ordered.map((pitchClass) => {
    const index = template.intervals.indexOf(pitchClassOf(pitchClass - root));
    const degree = template.degrees[index] as string;
    const steps = Number(degree.replace(/\D/g, '')) - 1;
    return {
      note: spellOnLetter(preferredNoteName(root), steps, pitchClass) ?? preferredNoteName(pitchClass),
      pitchClass,
      degree,
      interval: intervalFromDegree(degree),
    };
  });
}

/** Names the chord for a voicing; ranked candidates, best first. Empty when nothing matches. */
export function detectChord(voicing: Voicing, tuning: Tuning = STANDARD_GUITAR): ChordCandidate[] {
  const pitches = voicingPitches(voicing, tuning);
  if (pitches.length === 0) return [];
  const bass = pitchClassOf(Math.min(...pitches));
  const pitchClasses = [...new Set(pitches.map(pitchClassOf))];
  if (pitchClasses.length < 2) return [];
  const ordered = [...new Set([...pitches].sort((a, b) => a - b).map(pitchClassOf))];

  // Bass first so ties favor root-position readings, then ascending pitch class.
  const roots = [bass, ...pitchClasses.filter((pc) => pc !== bass).sort((a, b) => a - b)];
  const candidates: ChordCandidate[] = [];
  for (const root of roots) {
    const observed = new Set(pitchClasses.map((pc) => pitchClassOf(pc - root)));
    for (const template of CHORD_TEMPLATES) {
      const match = matchTemplate(observed, template);
      if (!match) continue;
      const slash = root !== bass;
      const score =
        BASE_SCORE - (slash ? SLASH_PENALTY : 0) - (match.missingFifth ? MISSING_FIFTH_PENALTY : 0);
      const name =
        preferredNoteName(root) + template.symbol + (slash ? `/${preferredNoteName(bass)}` : '');
      const tones = buildTones(root, template, ordered);
      candidates.push({
        name,
        root,
        quality: template.id,
        bass,
        score,
        inversion: inversionOf((tones[0] as ChordTone).degree),
        tones,
      });
    }
  }
  // Array.prototype.sort is stable, so generation order breaks ties.
  return candidates.sort((a, b) => b.score - a.score);
}
