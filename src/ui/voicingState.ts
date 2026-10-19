import { noteAt } from '../core/fretboard';
import { PitchClass, preferredNoteName } from '../core/notes';
import { Voicing } from '../core/chords';
import { HighlightedPosition } from './highlights';

/**
 * UI state of one string: a fret number (0 = open), 'x' = muted, null = not set.
 * Muted and unset strings both stay silent in the detected voicing.
 * Index 0 is the lowest string (see core/tuning.ts).
 */
export type StringState = number | 'x' | null;
export type VoicingState = readonly StringState[];
export type OpenMark = 'open' | 'muted' | 'unset';

export const EMPTY_VOICING_STATE: VoicingState = [null, null, null, null, null, null];

function withString(state: VoicingState, string: number, value: StringState): VoicingState {
  return state.map((current, i) => (i === string ? value : current));
}

/** Sets the fret on a string (one fret per string); clicking the same fret again clears it. */
export function toggleFret(state: VoicingState, string: number, fret: number): VoicingState {
  return withString(state, string, state[string] === fret ? null : fret);
}

/** Open-string column click: unset -> open -> muted -> unset. A fretted string becomes open. */
export function cycleOpenString(state: VoicingState, string: number): VoicingState {
  const current = state[string];
  const next: StringState = current === 0 ? 'x' : current === 'x' ? null : 0;
  return withString(state, string, next);
}

export function toVoicing(state: VoicingState): Voicing {
  return state.map((s) => (typeof s === 'number' ? s : null));
}

export function openMarks(state: VoicingState): OpenMark[] {
  return state.map((s) => (s === 0 ? 'open' : s === 'x' ? 'muted' : 'unset'));
}

/**
 * Dots to draw for a voicing; notes matching `rootPc` (the detected root) get the root role.
 * `labels` overrides the default note names, e.g. with the detected chord's spelling.
 */
export function voicingHighlights(
  state: VoicingState,
  rootPc: PitchClass | null,
  labels?: ReadonlyMap<PitchClass, string>,
): HighlightedPosition[] {
  const result: HighlightedPosition[] = [];
  state.forEach((value, string) => {
    if (typeof value !== 'number') return;
    const { pitchClass } = noteAt(string, value);
    result.push({
      string,
      fret: value,
      label: labels?.get(pitchClass) ?? preferredNoteName(pitchClass),
      role: rootPc !== null && pitchClass === rootPc ? 'root' : 'other',
    });
  });
  return result;
}
