import { describe, expect, it } from 'vitest';
import { noteAt } from '../core/fretboard';
import { buildChord } from '../core/harmony';
import { triadShapes } from '../core/practice';
import { getScale } from '../core/scales';
import { buildLabelMap, computeChordHighlights, computeHighlights, shapeHighlights } from './highlights';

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

describe('spelled string roots', () => {
  it('keeps the spelling of a string root (D# minor, not Eb minor)', () => {
    const labels = buildLabelMap('D#', getScale('natural-minor'), 'names');
    expect([...labels.values()]).toEqual(['D#', 'E#', 'F#', 'G#', 'A#', 'B', 'C#']);
  });

  it('lets a numeric root pick its own spelling (a tie goes to the first candidate)', () => {
    expect(buildLabelMap(3, getScale('natural-minor'), 'names').get(3)).toBe('Eb');
  });

  it('labels the dots of computeHighlights with the string spelling, root distinguished', () => {
    const dots = computeHighlights('D#', getScale('natural-minor'), 'names', 12);
    expect(new Set(dots.map((d) => d.label))).toEqual(
      new Set(['D#', 'E#', 'F#', 'G#', 'A#', 'B', 'C#']),
    );
    const roots = dots.filter((d) => d.role === 'root');
    expect(roots.length).toBeGreaterThan(0);
    expect(roots.every((d) => d.label === 'D#')).toBe(true);
  });

  it('shows the string root itself when no scale is chosen', () => {
    expect(buildLabelMap('Gb', null, 'names').get(6)).toBe('Gb');
  });

  it('does not change degrees and intervals modes for string roots', () => {
    const degrees = buildLabelMap('F#', getScale('major'), 'degrees');
    expect([...degrees.values()]).toEqual(['1', '2', '3', '4', '5', '6', '7']);
  });
});

describe('computeChordHighlights', () => {
  const gAug = buildChord('G', 'aug').tones;

  it('marks every position of each tone and only the root carries the root role', () => {
    const dots = computeChordHighlights(gAug, 'names', 12);
    expect(new Set(dots.map((d) => d.label))).toEqual(new Set(['G', 'B', 'D#']));
    const roots = dots.filter((d) => d.role === 'root');
    expect(roots.length).toBeGreaterThan(0);
    expect(roots.every((d) => d.label === 'G')).toBe(true);
  });

  it('labels by degree and by interval relative to the chord root', () => {
    expect(new Set(computeChordHighlights(gAug, 'degrees', 12).map((d) => d.label))).toEqual(
      new Set(['1', '3', '#5']),
    );
    expect(new Set(computeChordHighlights(gAug, 'intervals', 12).map((d) => d.label))).toEqual(
      new Set(['J1', 'M3', 'aug5']),
    );
  });

  it('puts each dot on a position of its own pitch class', () => {
    const pitchClassOfLabel = new Map(gAug.map((t) => [t.note, t.pitchClass] as const));
    for (const dot of computeChordHighlights(gAug, 'names', 24)) {
      expect(noteAt(dot.string, dot.fret).pitchClass).toBe(pitchClassOfLabel.get(dot.label));
    }
  });

  it('respects the fret count', () => {
    const twelve = computeChordHighlights(gAug, 'names', 12);
    const twentyFour = computeChordHighlights(gAug, 'names', 24);
    expect(twentyFour.length).toBeGreaterThan(twelve.length);
    expect(twelve.every((d) => d.fret <= 12)).toBe(true);
  });
});

describe('shapeHighlights', () => {
  // C major on strings 6-5-4: root 8/7/5, first 12/10/10, second 3/3/2.
  const shapes = triadShapes(0, 'maj', 0, 12);

  it('draws one dot per position of every shape, in shape order, lowest string first', () => {
    const dots = shapeHighlights(shapes, 'names');
    expect(dots.map(({ string, fret }) => `${string}:${fret}`)).toEqual([
      '0:8', '1:7', '2:5',
      '0:12', '1:10', '2:10',
      '0:3', '1:3', '2:2',
    ]);
  });

  it('labels the dots by note name, degree or interval of the chord tone', () => {
    expect(shapeHighlights(shapes, 'names').map((d) => d.label)).toEqual(['C', 'E', 'G', 'E', 'G', 'C', 'G', 'C', 'E']);
    expect(shapeHighlights(shapes, 'degrees').map((d) => d.label)).toEqual(['1', '3', '5', '3', '5', '1', '5', '1', '3']);
    expect(shapeHighlights(shapes, 'intervals').map((d) => d.label)).toEqual([
      'J1', 'M3', 'J5', 'M3', 'J5', 'J1', 'J5', 'J1', 'M3',
    ]);
  });

  it('marks as root only the chord root, in every mode', () => {
    for (const mode of ['names', 'degrees', 'intervals'] as const) {
      const roots = shapeHighlights(shapes, mode).filter((d) => d.role === 'root');
      expect(roots.map(({ string, fret }) => `${string}:${fret}`), mode).toEqual(['0:8', '2:10', '1:3']);
    }
  });

  it('uses the Practice spelling and leaves out every other chord note and every ring', () => {
    const dots = shapeHighlights(triadShapes(1, 'maj', 3, 12), 'names');
    expect(new Set(dots.map((d) => d.label))).toEqual(new Set(['Db', 'F', 'Ab']));
    expect(dots).toHaveLength(9);
    expect(dots.some((d) => d.marked)).toBe(false);
    expect(computeChordHighlights(buildChord('C', 'maj').tones, 'names', 12).length).toBeGreaterThan(9);
  });

  it('is empty without shapes', () => {
    expect(shapeHighlights([], 'names')).toEqual([]);
  });
});
