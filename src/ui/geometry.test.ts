import { describe, expect, it } from 'vitest';
import {
  OPEN_COLUMN_X,
  fretLabelFrets,
  fretLineX,
  markerFrets,
  noteCenterX,
  stringY,
} from './geometry';

describe('fretLineX', () => {
  it('puts the nut at 0 and the last fret at the board width', () => {
    expect(fretLineX(0, 24, 1000)).toBe(0);
    expect(fretLineX(24, 24, 1000)).toBeCloseTo(1000, 6);
    expect(fretLineX(12, 12, 800)).toBeCloseTo(800, 6);
  });

  it('is strictly increasing with decreasing spacing', () => {
    let prevGap = Infinity;
    for (let fret = 1; fret <= 24; fret++) {
      const gap = fretLineX(fret, 24, 1000) - fretLineX(fret - 1, 24, 1000);
      expect(gap).toBeGreaterThan(0);
      expect(gap).toBeLessThan(prevGap);
      prevGap = gap;
    }
  });

  it('follows the twelfth-root-of-two rule: fret 12 sits at half the scale length', () => {
    // On a 24-fret board, fret 12 is at 0.5 / 0.75 of the board width.
    expect(fretLineX(12, 24, 900)).toBeCloseTo(600, 6);
  });
});

describe('noteCenterX', () => {
  it('places fret 0 in the open column left of the nut', () => {
    expect(noteCenterX(0, 24, 1000)).toBe(OPEN_COLUMN_X);
    expect(OPEN_COLUMN_X).toBeLessThan(0);
  });

  it('places a fretted note midway between its two fret lines', () => {
    const expected = (fretLineX(4, 12, 800) + fretLineX(5, 12, 800)) / 2;
    expect(noteCenterX(5, 12, 800)).toBeCloseTo(expected, 6);
  });
});

describe('stringY', () => {
  it('draws the highest string on top and the lowest at the bottom', () => {
    expect(stringY(5, 6, 150)).toBe(0);
    expect(stringY(0, 6, 150)).toBe(150);
  });

  it('spaces strings evenly', () => {
    expect(stringY(4, 6, 150)).toBe(30);
    expect(stringY(3, 6, 150)).toBe(60);
  });
});

describe('markerFrets', () => {
  it('returns single dots at 3, 5, 7, 9 and double dots at 12 and 24', () => {
    const markers = markerFrets(24);
    expect(markers.filter((m) => !m.double).map((m) => m.fret)).toEqual([3, 5, 7, 9, 15, 17, 19, 21]);
    expect(markers.filter((m) => m.double).map((m) => m.fret)).toEqual([12, 24]);
  });

  it('only includes markers within the shown range', () => {
    const markers = markerFrets(12);
    expect(markers.map((m) => m.fret)).toEqual([3, 5, 7, 9, 12]);
    expect(markers.find((m) => m.fret === 12)?.double).toBe(true);
  });
});

describe('fretLabelFrets', () => {
  it('lists fret numbers 1..fretCount', () => {
    expect(fretLabelFrets(12)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
    expect(fretLabelFrets(24)).toHaveLength(24);
  });
});
