import { describe, expect, it } from 'vitest';
import { INTERVAL_SEMITONES } from '../core/intervalPractice';
import { INTERVAL_NAMES } from './intervalText';

describe('interval names', () => {
  it('names every one of the twelve intervals, each differently', () => {
    const names = INTERVAL_SEMITONES.map((semitones) => INTERVAL_NAMES[semitones]);
    expect(names.every((name) => typeof name === 'string' && name.length > 0)).toBe(true);
    expect(new Set(names).size).toBe(12);
  });

  it('uses the expected Spanish names at the ends and the tritone', () => {
    expect(INTERVAL_NAMES[1]).toBe('segunda menor');
    expect(INTERVAL_NAMES[6]).toBe('cuarta aumentada');
    expect(INTERVAL_NAMES[12]).toBe('octava justa');
  });
});
