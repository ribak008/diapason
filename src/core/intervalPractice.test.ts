import { describe, expect, it } from 'vitest';
import {
  DEFAULT_TIMER,
  INTERVAL_SEMITONES,
  TIMER_MAX_SECONDS,
  TIMER_MIN_SECONDS,
  arrivalMidi,
  clampTimerSeconds,
  generateIntervalPrompt,
  midiToFrequency,
  startPitchClass,
} from './intervalPractice';

describe('interval practice', () => {
  it('lists the twelve ascending intervals from a minor second to the octave', () => {
    expect(INTERVAL_SEMITONES).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
  });

  it('maps MIDI numbers to equal-tempered frequencies', () => {
    expect(midiToFrequency(69)).toBe(440);
    expect(midiToFrequency(81)).toBeCloseTo(880, 6);
    expect(midiToFrequency(60)).toBeCloseTo(261.6256, 3);
  });

  it('picks the first and last combination at the ends of the random range', () => {
    expect(generateIntervalPrompt(() => 0)).toEqual({ startMidi: 52, semitones: 1 });
    expect(generateIntervalPrompt(() => 0.999999)).toEqual({ startMidi: 63, semitones: 12 });
  });

  it('can reach all 144 combinations', () => {
    const seen = new Set<string>();
    for (let i = 0; i < 144; i++) {
      const p = generateIntervalPrompt(() => (i + 0.5) / 144);
      seen.add(`${p.startMidi}:${p.semitones}`);
    }
    expect(seen.size).toBe(144);
  });

  it('keeps every arrival note at or below D#5 and every start between E3 and D#4', () => {
    for (let i = 0; i < 1000; i++) {
      const p = generateIntervalPrompt(() => i / 1000);
      expect(p.startMidi).toBeGreaterThanOrEqual(52);
      expect(p.startMidi).toBeLessThanOrEqual(63);
      expect(arrivalMidi(p)).toBeLessThanOrEqual(75);
    }
  });

  it('lands an octave exactly 12 semitones above the start', () => {
    expect(arrivalMidi({ startMidi: 60, semitones: 12 })).toBe(72);
  });

  it('never repeats the previous prompt', () => {
    const previous = { startMidi: 52, semitones: 1 };
    for (let i = 0; i < 143; i++) {
      expect(generateIntervalPrompt(() => (i + 0.5) / 143, previous)).not.toEqual(previous);
    }
  });

  it('can still reach every other combination when a previous prompt is given', () => {
    const previous = { startMidi: 60, semitones: 5 };
    const seen = new Set<string>();
    for (let i = 0; i < 143; i++) {
      const p = generateIntervalPrompt(() => (i + 0.5) / 143, previous);
      seen.add(`${p.startMidi}:${p.semitones}`);
    }
    expect(seen.size).toBe(143);
  });

  it('reports the start pitch class', () => {
    expect(startPitchClass({ startMidi: 52, semitones: 3 })).toBe(4);
  });

  it('starts with the timer off and 10 seconds', () => {
    expect(DEFAULT_TIMER).toEqual({ enabled: false, seconds: 10 });
    expect([TIMER_MIN_SECONDS, TIMER_MAX_SECONDS]).toEqual([3, 60]);
  });

  it('clamps the timer seconds to 3..60, rounds them and falls back to 10 for non-numbers', () => {
    expect(clampTimerSeconds(1)).toBe(3);
    expect(clampTimerSeconds(100)).toBe(60);
    expect(clampTimerSeconds(7.6)).toBe(8);
    expect(clampTimerSeconds(25)).toBe(25);
    expect(clampTimerSeconds(Number.NaN)).toBe(10);
  });
});
