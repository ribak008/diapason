import { PitchClass, pitchClassOf } from './notes';

/** The twelve ascending intervals, from a minor second (1 semitone) to the octave (12). */
export const INTERVAL_SEMITONES: readonly number[] = Array.from({ length: 12 }, (_, i) => i + 1);

/** The start note stays between E3 and D#4, so the arrival note is at most D#5. */
export const START_MIDI_MIN = 52;
export const START_MIDI_MAX = 63;

export interface IntervalPrompt {
  startMidi: number;
  semitones: number;
}

/** Equal temperament, A4 (MIDI 69) = 440 Hz. */
export const midiToFrequency = (midi: number): number => 440 * 2 ** ((midi - 69) / 12);

export const arrivalMidi = (prompt: IntervalPrompt): number => prompt.startMidi + prompt.semitones;

export const startPitchClass = (prompt: IntervalPrompt): PitchClass => pitchClassOf(prompt.startMidi);

const ALL_PROMPTS: readonly IntervalPrompt[] = Array.from(
  { length: START_MIDI_MAX - START_MIDI_MIN + 1 },
  (_, i) => START_MIDI_MIN + i,
).flatMap((startMidi) => INTERVAL_SEMITONES.map((semitones) => ({ startMidi, semitones })));

/** A random start note and interval, never equal to `previous`; draws from `random` once. */
export function generateIntervalPrompt(random: () => number, previous?: IntervalPrompt): IntervalPrompt {
  const candidates = previous
    ? ALL_PROMPTS.filter((p) => p.startMidi !== previous.startMidi || p.semitones !== previous.semitones)
    : ALL_PROMPTS;
  const index = Math.min(candidates.length - 1, Math.floor(random() * candidates.length));
  return { ...(candidates[index] as IntervalPrompt) };
}

/** Automatic advance: when `enabled`, the next interval comes after `seconds`. */
export interface IntervalTimerSettings {
  enabled: boolean;
  seconds: number;
}

export const TIMER_MIN_SECONDS = 3;
export const TIMER_MAX_SECONDS = 60;
export const DEFAULT_TIMER: IntervalTimerSettings = { enabled: false, seconds: 10 };

/** A whole number of seconds between 3 and 60; anything that is not a number becomes the default of 10. */
export function clampTimerSeconds(value: number): number {
  if (!Number.isFinite(value)) return DEFAULT_TIMER.seconds;
  return Math.min(TIMER_MAX_SECONDS, Math.max(TIMER_MIN_SECONDS, Math.round(value)));
}
