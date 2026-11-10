import { describe, expect, it } from 'vitest';
import { lcg } from '../test/voiceLeadingFixtures';
import { PLUCK_DECAY, PLUCK_FADE_SECONDS, pluckSamples } from './karplusStrong';

describe('pluckSamples', () => {
  it('exposes the decay and fade constants', () => {
    expect(PLUCK_DECAY).toBe(0.996);
    expect(PLUCK_FADE_SECONDS).toBe(0.03);
  });

  it('starts with one period of noise and has the requested length', () => {
    const s = pluckSamples(1000, 8000, 1, () => 0.75); // period 8, noise 0.5
    expect(s.length).toBe(8000);
    expect([...s.slice(0, 8)]).toEqual(Array(8).fill(0.5));
    expect(s[8]).toBeCloseTo(0.996 * 0.5, 6);
  });

  it('decays, stays within [-1, 1] and ends silent', () => {
    const s = pluckSamples(220, 8000, 1, lcg(5));
    const energy = (from: number) => s.slice(from, from + 36).reduce((a, x) => a + x * x, 0);
    expect(energy(7000)).toBeLessThan(energy(0));
    expect(s.every((x) => Math.abs(x) <= 1)).toBe(true);
    expect(s[s.length - 1]).toBeCloseTo(0);
  });

  it('fades the last samples linearly to silence', () => {
    // Constant noise keeps the ring at a known level, so the ramp is directly visible.
    const s = pluckSamples(1000, 8000, 1, () => 0.75);
    const fade = Math.round(PLUCK_FADE_SECONDS * 8000);
    const before = s[s.length - fade - 1]!;
    const middle = s[s.length - Math.floor(fade / 2)]!;
    expect(Math.abs(middle)).toBeLessThan(Math.abs(before));
    expect(Math.abs(middle)).toBeGreaterThan(0);
  });

  it('is deterministic for the same random source', () => {
    expect(pluckSamples(330, 8000, 0.5, lcg(9))).toEqual(pluckSamples(330, 8000, 0.5, lcg(9)));
  });
});
