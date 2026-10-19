import { describe, expect, it } from 'vitest';
import { STANDARD_GUITAR } from './tuning';

describe('STANDARD_GUITAR', () => {
  it('has six strings, lowest first: E2 A2 D3 G3 B3 E4', () => {
    expect(STANDARD_GUITAR.strings).toEqual([40, 45, 50, 55, 59, 64]);
  });
  it('has a name', () => {
    expect(STANDARD_GUITAR.name).toBe('Standard');
  });
});
