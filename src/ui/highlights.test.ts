import { describe, expect, it } from 'vitest';
import { getScale } from '../core/scales';
import { buildLabelMap, computeHighlights } from './highlights';

const major = getScale('major');
const minorPentatonic = getScale('minor-pentatonic');

describe('buildLabelMap', () => {
  it('labels a single note by name, degree and interval', () => {
    expect(buildLabelMap(2, null, 'names').get(2)).toBe('D');
    expect(buildLabelMap(2, null, 'degrees').get(2)).toBe('1');
    expect(buildLabelMap(2, null, 'intervals').get(2)).toBe('J1');
    expect(buildLabelMap(2, null, 'names').size).toBe(1);
  });

  it('spells scale notes for the key', () => {
    const labels = buildLabelMap(5, major, 'names'); // F major
    expect(labels.get(10)).toBe('Bb');
    expect(labels.size).toBe(7);
  });

  it('uses scale degrees', () => {
    const labels = buildLabelMap(9, minorPentatonic, 'degrees'); // A minor pentatonic
    expect([...labels.entries()].sort((a, b) => a[0] - b[0])).toEqual([
      [0, 'b3'],
      [2, '4'],
      [4, '5'],
      [7, 'b7'],
      [9, '1'],
    ]);
  });

  it('uses intervals from the root', () => {
    const labels = buildLabelMap(0, major, 'intervals');
    expect(labels.get(4)).toBe('M3');
    expect(labels.get(7)).toBe('J5');
    expect(labels.get(0)).toBe('J1');
  });
});

describe('computeHighlights', () => {
  it('highlights every position of the single note, all as root', () => {
    const result = computeHighlights(2, null, 'names', 24);
    expect(result.length).toBeGreaterThan(0);
    expect(result.every((h) => h.role === 'root' && h.label === 'D')).toBe(true);
    // D on the A string is at fret 5 (string index 1).
    expect(result).toContainEqual({ string: 1, fret: 5, label: 'D', role: 'root' });
  });

  it('highlights scale notes and distinguishes the root', () => {
    const result = computeHighlights(9, minorPentatonic, 'names', 12);
    const pcs = new Set(result.map((h) => h.label));
    expect(pcs).toEqual(new Set(['A', 'C', 'D', 'E', 'G']));
    const roots = result.filter((h) => h.role === 'root');
    expect(roots.length).toBeGreaterThan(0);
    expect(roots.every((h) => h.label === 'A')).toBe(true);
    expect(result.filter((h) => h.role === 'other').every((h) => h.label !== 'A')).toBe(true);
  });

  it('respects the fret count', () => {
    const twelve = computeHighlights(0, major, 'names', 12);
    const twentyFour = computeHighlights(0, major, 'names', 24);
    expect(Math.max(...twelve.map((h) => h.fret))).toBeLessThanOrEqual(12);
    expect(twentyFour.length).toBeGreaterThan(twelve.length);
  });
});

describe('buildLabelMap: tritone spelling in intervals mode', () => {
  it('uses aug4 in Lydian and dis5 in Locrian', () => {
    expect(buildLabelMap(0, getScale('lydian'), 'intervals').get(6)).toBe('aug4');
    expect(buildLabelMap(0, getScale('locrian'), 'intervals').get(6)).toBe('dis5');
  });
});
