import { midiToFrequency } from './intervalPractice';
import { STANDARD_GUITAR } from './tuning';

export const TUNED_CENTS = 3;
/** A string in tune stays so up to here; without this gap the verdict flickers at the margin. */
export const RELEASE_CENTS = 5;
/** Anything farther than a semitone is another sound or a peg being turned: it never unmarks a string. */
const FAR_CENTS = 100;
/** How long a verdict must hold before a string is marked or unmarked. */
export const HOLD_MS = 500;
export const MEDIAN_SIZE = 7;
/** Readings in a row on another string before the tuner moves to it. */
export const SWITCH_READINGS = 2;

/** Frequencies of the open strings; index 0 is the lowest string. */
export const STRING_HZ: readonly number[] = STANDARD_GUITAR.strings.map(midiToFrequency);

export interface StringReading {
  readonly string: number;
  readonly cents: number;
}

export function nearestString(hz: number): StringReading {
  return STRING_HZ.map((target, string) => ({ string, cents: 1200 * Math.log2(hz / target) })).reduce((best, next) =>
    Math.abs(next.cents) < Math.abs(best.cents) ? next : best,
  );
}

export type Verdict = 'flat' | 'tuned' | 'sharp';

/** Judges the rounded cents, the number on screen. A string that was in tune gets a wider margin. */
export function verdict(cents: number, wasTuned = false): Verdict {
  const shown = Math.round(cents);
  if (Math.abs(shown) <= (wasTuned ? RELEASE_CENTS : TUNED_CENTS)) return 'tuned';
  return shown < 0 ? 'flat' : 'sharp';
}

export interface TunerState {
  readonly string: number | null;
  /** Smoothed distance to the string, or `null` before the first note. */
  readonly cents: number | null;
  readonly verdict: Verdict | null;
  readonly sounding: boolean;
  readonly tuned: readonly boolean[];
  /** Latest readings of the current string, oldest first. */
  readonly history: readonly number[];
  /** Readings in a row of a string that is not the current one. */
  readonly pending: readonly StringReading[];
  /** Since when the string has been continuously in or out of tune. */
  readonly hold: { readonly inTune: boolean; readonly since: number } | null;
}

export const EMPTY_TUNER: TunerState = {
  string: null,
  cents: null,
  verdict: null,
  sounding: false,
  tuned: STRING_HZ.map(() => false),
  history: [],
  pending: [],
  hold: null,
};

function median(values: readonly number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = sorted.length >> 1;
  return sorted.length % 2 === 1 ? sorted[middle]! : (sorted[middle - 1]! + sorted[middle]!) / 2;
}

/** The state after one more reading; `hz` is `null` when nothing clear sounds. */
export function nextTuner(state: TunerState, hz: number | null, nowMs: number): TunerState {
  if (hz === null) {
    // Already silent: the same object, so nothing re-renders while waiting for a note.
    if (!state.sounding && state.pending.length === 0) return state;
    return { ...state, sounding: false, history: [], pending: [], hold: null };
  }

  const reading = nearestString(hz);
  let { string, history, hold } = state;
  const wasTuned = state.verdict === 'tuned' && reading.string === string;
  if (reading.string !== string) {
    const pending = [...state.pending.filter((p) => p.string === reading.string), reading];
    if (pending.length < SWITCH_READINGS) return { ...state, pending };
    string = reading.string;
    history = pending.map((p) => p.cents);
    hold = null;
  } else {
    history = [...history, reading.cents].slice(-MEDIAN_SIZE);
  }

  const cents = median(history);
  const judged = verdict(cents, wasTuned);
  const inTune = judged === 'tuned';
  if (hold?.inTune !== inTune) hold = { inTune, since: nowMs };
  const settled = nowMs - hold.since >= HOLD_MS && Math.abs(cents) <= FAR_CENTS;
  const tuned = settled ? state.tuned.map((mark, i) => (i === string ? inTune : mark)) : state.tuned;
  return { string, cents, verdict: judged, sounding: true, tuned, history, pending: [], hold };
}
