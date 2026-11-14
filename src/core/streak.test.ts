import { describe, expect, it } from 'vitest';
import { nextStreak } from './streak';

describe('nextStreak', () => {
  it('grows on a right answer', () => {
    expect(nextStreak(2, true)).toBe(3);
  });
  it('resets on a wrong answer', () => {
    expect(nextStreak(5, false)).toBe(0);
  });
});
