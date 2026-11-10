import { HarmonyChord, buildChord, getDegrees } from './harmony';
import { KeyMode, getKey } from './keys';
import { PRACTICE_INVERSIONS, PracticeInversion, TRIAD_STRING_SETS, chordTriadShapes } from './practice';

export interface ProgressionStep {
  /** Scale degree, 1..7. */
  readonly degree: number;
  /** Harmonic-minor V: build a major triad on this degree instead of the diatonic one. */
  readonly major?: true;
}

export interface Progression {
  readonly id: string;
  readonly mode: KeyMode;
  readonly numerals: string;
  readonly style: string;
  readonly steps: readonly ProgressionStep[];
}

const diatonic = (degree: number): ProgressionStep => ({ degree });
const majorOn = (degree: number): ProgressionStep => ({ degree, major: true });

export const PROGRESSIONS: readonly Progression[] = [
  {
    id: 'major-classical',
    mode: 'major',
    numerals: 'I–IV–V–I',
    style: 'típica de la música clásica',
    steps: [diatonic(1), diatonic(4), diatonic(5), diatonic(1)],
  },
  {
    id: 'major-pop',
    mode: 'major',
    numerals: 'I–V–vi–IV',
    style: 'típica del pop',
    steps: [diatonic(1), diatonic(5), diatonic(6), diatonic(4)],
  },
  {
    id: 'major-fifties',
    mode: 'major',
    numerals: 'I–vi–IV–V',
    style: 'típica de los años 50',
    steps: [diatonic(1), diatonic(6), diatonic(4), diatonic(5)],
  },
  {
    id: 'major-pop-minor-start',
    mode: 'major',
    numerals: 'vi–IV–I–V',
    style: 'típica del pop',
    steps: [diatonic(6), diatonic(4), diatonic(1), diatonic(5)],
  },
  {
    id: 'major-jazz',
    mode: 'major',
    numerals: 'ii–V–I',
    style: 'típica del jazz (aquí en tríadas)',
    steps: [diatonic(2), diatonic(5), diatonic(1)],
  },
  {
    id: 'major-rock',
    mode: 'major',
    numerals: 'I–IV–I–V',
    style: 'típica del rock y el folk',
    steps: [diatonic(1), diatonic(4), diatonic(1), diatonic(5)],
  },
  {
    id: 'minor-classical',
    mode: 'minor',
    numerals: 'i–iv–V–i',
    style: 'típica de la música clásica (V mayor)',
    steps: [diatonic(1), diatonic(4), majorOn(5), diatonic(1)],
  },
  {
    id: 'minor-pop',
    mode: 'minor',
    numerals: 'i–VI–III–VII',
    style: 'típica del pop y el rock',
    steps: [diatonic(1), diatonic(6), diatonic(3), diatonic(7)],
  },
  {
    id: 'minor-andalusian',
    mode: 'minor',
    numerals: 'i–VII–VI–V',
    style: 'la cadencia andaluza (V mayor)',
    steps: [diatonic(1), diatonic(7), diatonic(6), majorOn(5)],
  },
  {
    id: 'minor-jazz',
    mode: 'minor',
    numerals: 'ii°–V–i',
    style: 'típica del jazz en menor (V mayor)',
    steps: [diatonic(2), majorOn(5), diatonic(1)],
  },
];

/** The chords of a progression in the given key (a circle-of-fifths position of the mode). */
export function progressionChords(progression: Progression, keyPosition: number): readonly HarmonyChord[] {
  const degrees = getDegrees(keyPosition, progression.mode);
  return progression.steps.map((step) => {
    const info = degrees[step.degree - 1]!;
    return step.major ? buildChord(info.note, 'maj') : info.triad;
  });
}

export interface VoiceLeadingSettings {
  /** Enabled string sets: the lowest core string index of each, values from TRIAD_STRING_SETS. */
  readonly stringSets: readonly number[];
}

export const DEFAULT_VOICE_LEADING_SETTINGS: VoiceLeadingSettings = { stringSets: TRIAD_STRING_SETS };

export interface VoiceLeadingPrompt {
  readonly keyPosition: number;
  readonly mode: KeyMode;
  /** The key as the app writes it, e.g. "C mayor". */
  readonly keyName: string;
  readonly progression: Progression;
  readonly chords: readonly HarmonyChord[];
  readonly stringSet: number;
  /** The inversion the first chord must be played in. */
  readonly firstInversion: PracticeInversion;
}

export function buildVoiceLeadingPrompt(
  keyPosition: number,
  mode: KeyMode,
  progressionId: string,
  stringSet: number,
  firstInversion: PracticeInversion,
): VoiceLeadingPrompt {
  const progression = PROGRESSIONS.find((p) => p.id === progressionId);
  if (!progression) throw new Error(`Unknown progression: ${progressionId}`);
  if (progression.mode !== mode) throw new Error(`Progression ${progressionId} is not in ${mode} mode`);
  return {
    keyPosition,
    mode,
    keyName: getKey(keyPosition, mode).name,
    progression,
    chords: progressionChords(progression, keyPosition),
    stringSet,
    firstInversion,
  };
}

/** Every chord has a shape on the string set within the frets, and the first one in the forced inversion. */
export function isVoiceLeadingPlayable(prompt: VoiceLeadingPrompt, fretCount: 12 | 24): boolean {
  const shapes = prompt.chords.map((chord) => chordTriadShapes(chord, prompt.stringSet, fretCount));
  if (shapes.some((s) => s.length === 0)) return false;
  return shapes[0]!.some((shape) => shape.inversion === prompt.firstInversion);
}

const MAX_REDRAWS = 20;
const KEY_COUNT = 24;

const modeOf = (keyIndex: number): KeyMode => (keyIndex < 12 ? 'major' : 'minor');
const progressionsOf = (mode: KeyMode): readonly Progression[] => PROGRESSIONS.filter((p) => p.mode === mode);
const pickIndex = (length: number, random: () => number): number =>
  Math.min(length - 1, Math.floor(random() * length));

const samePrompt = (a: VoiceLeadingPrompt, b: VoiceLeadingPrompt): boolean =>
  a.keyPosition === b.keyPosition &&
  a.mode === b.mode &&
  a.progression.id === b.progression.id &&
  a.stringSet === b.stringSet &&
  a.firstInversion === b.firstInversion;

/** Indices of one draw: key (0-11 major, 12-23 minor), progression within its mode, string set, inversion. */
type Combo = readonly [key: number, progression: number, stringSet: number, inversion: number];

/**
 * A random playable prompt on an enabled string set that differs from `previous`. It redraws a bounded number
 * of times, then scans every combination deterministically after the last draw, so even a constant random
 * source yields an acceptable prompt.
 */
export function generateVoiceLeadingPrompt(
  settings: VoiceLeadingSettings,
  fretCount: 12 | 24,
  random: () => number,
  previous?: VoiceLeadingPrompt,
): VoiceLeadingPrompt {
  if (settings.stringSets.length === 0) throw new Error('Voice-leading settings need at least one string set');
  const sets = settings.stringSets;

  const build = ([key, progression, stringSet, inversion]: Combo): VoiceLeadingPrompt => {
    const mode = modeOf(key);
    return buildVoiceLeadingPrompt(
      key % 12,
      mode,
      progressionsOf(mode)[progression]!.id,
      sets[stringSet]!,
      PRACTICE_INVERSIONS[inversion]!,
    );
  };
  const acceptable = (prompt: VoiceLeadingPrompt): boolean =>
    isVoiceLeadingPlayable(prompt, fretCount) && !(previous && samePrompt(prompt, previous));

  const draw = (): Combo => {
    const key = pickIndex(KEY_COUNT, random);
    const progression = pickIndex(progressionsOf(modeOf(key)).length, random);
    const stringSet = pickIndex(sets.length, random);
    const inversion = pickIndex(PRACTICE_INVERSIONS.length, random);
    return [key, progression, stringSet, inversion];
  };

  let last = draw();
  for (let tries = 0; !acceptable(build(last)) && tries < MAX_REDRAWS; tries++) last = draw();
  if (acceptable(build(last))) return build(last);

  const combos: Combo[] = [];
  for (let key = 0; key < KEY_COUNT; key++) {
    for (let progression = 0; progression < progressionsOf(modeOf(key)).length; progression++) {
      for (let stringSet = 0; stringSet < sets.length; stringSet++) {
        for (let inversion = 0; inversion < PRACTICE_INVERSIONS.length; inversion++) {
          combos.push([key, progression, stringSet, inversion]);
        }
      }
    }
  }
  const start = combos.findIndex((c) => c.every((value, i) => value === last[i]));
  for (let offset = 1; offset < combos.length; offset++) {
    const candidate = build(combos[(start + offset) % combos.length]!);
    if (acceptable(candidate)) return candidate;
  }
  throw new Error('No playable voice-leading prompt for these settings');
}
