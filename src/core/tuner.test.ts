import { describe, expect, it } from 'vitest';
import { EMPTY_TUNER, nearestString, nextTuner, STRING_HZ, verdict, type TunerState } from './tuner';

const at = (string: number, cents = 0) => STRING_HZ[string]! * 2 ** (cents / 1200);

/** Feeds one reading every 50 ms, starting at `from`. */
function feed(state: TunerState, readings: readonly (number | null)[], from = 0): TunerState {
  return readings.reduce<TunerState>((s, hz, i) => nextTuner(s, hz, from + i * 50), state);
}
const times = (count: number, hz: number | null) => Array.from({ length: count }, () => hz);

describe('nearestString', () => {
  it('maps every open string to itself', () => {
    STRING_HZ.forEach((hz, string) => {
      expect(nearestString(hz).string).toBe(string);
      expect(nearestString(hz).cents).toBeCloseTo(0, 6);
    });
  });

  it('gives the signed distance in cents', () => {
    expect(nearestString(at(1, -18)).string).toBe(1);
    expect(nearestString(at(1, -18)).cents).toBeCloseTo(-18, 6);
    expect(nearestString(at(4, 120)).cents).toBeCloseTo(120, 6);
  });
});

describe('verdict', () => {
  it('judges the rounded cents, the same number that is shown', () => {
    expect([-3.6, -3.4, 0, 3, 3.4, 4].map((cents) => verdict(cents))).toEqual(['flat', 'tuned', 'tuned', 'tuned', 'tuned', 'sharp']);
  });
});

describe('nextTuner', () => {
  it('shows a string after two readings in a row', () => {
    expect(feed(EMPTY_TUNER, [at(1)]).string).toBeNull();
    const state = feed(EMPTY_TUNER, [at(1, -18), at(1, -18)]);
    expect(state.string).toBe(1);
    expect(state.cents).toBeCloseTo(-18, 6);
    expect(state.sounding).toBe(true);
  });

  it('ignores one stray reading of another string and follows two', () => {
    const start = feed(EMPTY_TUNER, times(5, at(0)));
    const stray = nextTuner(start, at(5), 250);
    expect(stray.string).toBe(0);
    expect(feed(stray, [at(0), at(5)], 300).string).toBe(0);
    const moved = nextTuner(stray, at(5, 10), 300);
    expect(moved.string).toBe(5);
    expect(moved.cents).toBeCloseTo(5, 6);
  });

  it('smooths one outlier among several readings', () => {
    const state = feed(EMPTY_TUNER, [at(2, 1), at(2, 1), at(2, 40), at(2, 1), at(2, 1)]);
    expect(state.cents).toBeCloseTo(1, 6);
  });

  it('marks a string after half a second in tune, not before', () => {
    // The string is accepted on the second reading (50 ms), which starts the hold.
    expect(feed(EMPTY_TUNER, times(11, at(3))).tuned[3]).toBe(false);
    const state = feed(EMPTY_TUNER, times(12, at(3)));
    expect(state.tuned).toEqual([false, false, false, true, false, false]);
  });

  it('unmarks a tuned string only after half a second out of tune', () => {
    const tuned = feed(EMPTY_TUNER, times(12, at(3)));
    expect(feed(tuned, times(8, at(3, 20)), 600).tuned[3]).toBe(true);
    expect(feed(tuned, times(14, at(3, 20)), 600).tuned[3]).toBe(false);
  });

  it('keeps the last reading in silence and starts the hold again', () => {
    const almost = feed(EMPTY_TUNER, times(8, at(3)));
    const silent = nextTuner(almost, null, 400);
    expect(silent).toMatchObject({ string: 3, sounding: false });
    expect(silent.cents).toBeCloseTo(0, 6);
    expect(feed(silent, times(5, at(3)), 450).tuned[3]).toBe(false);
  });

  it('returns the same state while the silence goes on', () => {
    expect(nextTuner(EMPTY_TUNER, null, 0)).toBe(EMPTY_TUNER);
    const silent = feed(EMPTY_TUNER, [at(3), at(3), null]);
    expect(nextTuner(silent, null, 150)).toBe(silent);
    // A lone reading that led nowhere is forgotten, so it cannot pair up with a later one.
    expect(feed(EMPTY_TUNER, [at(3), null, at(3)]).string).toBeNull();
  });

  it('does not flicker around the margin: in tune at 3 cents, out again only beyond 5', () => {
    const verdictAt = (state: TunerState, cents: number, from: number) => feed(state, times(7, at(3, cents)), from);
    const near = verdictAt(EMPTY_TUNER, 4, 0);
    expect(near.verdict).toBe('sharp');
    const tuned = verdictAt(near, 3, 350);
    expect(tuned.verdict).toBe('tuned');
    const drifted = verdictAt(tuned, 5, 700);
    expect(drifted.verdict).toBe('tuned');
    expect(verdictAt(drifted, 6, 1050).verdict).toBe('sharp');
    expect(verdictAt(drifted, -6, 1050).verdict).toBe('flat');
  });

  it('does not unmark a string for a sound over a semitone away, such as electrical buzz', () => {
    const tuned = feed(EMPTY_TUNER, times(12, at(1)));
    expect(tuned.tuned[1]).toBe(true);
    expect(feed(tuned, times(30, 100), 600).tuned[1]).toBe(true);
    expect(feed(tuned, times(30, 120), 600).tuned[1]).toBe(true);
  });

  it('keeps the other marks when the string changes', () => {
    const state = feed(feed(EMPTY_TUNER, times(12, at(0))), times(13, at(1)), 600);
    expect(state.tuned.slice(0, 2)).toEqual([true, true]);
  });

  it('does not change the state it receives', () => {
    const start = feed(EMPTY_TUNER, times(11, at(3)));
    const copy = structuredClone(start);
    nextTuner(start, at(3), 550);
    expect(start).toEqual(copy);
  });
});
