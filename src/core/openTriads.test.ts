import { describe, expect, it } from 'vitest';
import { noteAt } from './fretboard';
import {
  MAX_OPEN_TRIAD_SPAN,
  OPEN_TRIAD_STRING_SETS,
  PRACTICE_INVERSIONS,
  PRACTICE_QUALITIES,
  PracticeInversion,
  StringTriple,
  openTriadShapes,
} from './practice';

/** The open set written the way the owner reads it, e.g. '5-4-2'. */
const set = (label: string): StringTriple => {
  const found = OPEN_TRIAD_STRING_SETS.find((strings) => strings.map((s) => 6 - s).join('-') === label);
  if (!found) throw new Error(`No open set ${label}`);
  return found;
};

describe('openTriadShapes', () => {
  it('lists the eight sets that skip exactly one string', () => {
    expect(OPEN_TRIAD_STRING_SETS.map((strings) => strings.map((s) => 6 - s).join('-'))).toEqual([
      '6-5-3', '6-4-3', '6-4-2', '5-4-2', '5-3-2', '5-3-1', '4-3-1', '4-2-1',
    ]);
  });

  it('spells the three inversions of C major from the lowest string up', () => {
    const shapes = openTriadShapes(0, 'maj', set('5-4-2'), 24);
    const notes = (inversion: PracticeInversion) =>
      shapes.find((shape) => shape.inversion === inversion)?.tones.map((tone) => tone.note);
    expect(notes('root')).toEqual(['C', 'G', 'E']);
    expect(notes('first')).toEqual(['E', 'C', 'G']);
    expect(notes('second')).toEqual(['G', 'E', 'C']);
  });

  it('spells the tones like Practice does (C#m, not Dbm)', () => {
    expect(openTriadShapes(1, 'min', set('5-4-2'), 12)[0]?.tones.map((tone) => tone.note)).toEqual(['C#', 'G#', 'E']);
  });

  it('reaches six frets: C major root position on strings 5-3-2 is frets 3, 0 and 5', () => {
    const root = openTriadShapes(0, 'maj', set('5-3-2'), 12).filter((shape) => shape.inversion === 'root');
    expect(root.map((shape) => shape.positions)).toEqual([
      [{ string: 1, fret: 3 }, { string: 3, fret: 0 }, { string: 4, fret: 5 }],
    ]);
  });

  it('is always the closed triad with its middle note an octave higher, within the span', () => {
    let checked = 0;
    for (const strings of OPEN_TRIAD_STRING_SETS) {
      for (const quality of PRACTICE_QUALITIES) {
        for (let root = 0; root < 12; root++) {
          for (const { positions, tones } of openTriadShapes(root, quality, strings, 24)) {
            expect(positions.map((p) => p.string)).toEqual(strings);
            const frets = positions.map((p) => p.fret);
            expect(Math.max(...frets) - Math.min(...frets)).toBeLessThanOrEqual(MAX_OPEN_TRIAD_SPAN);
            const pitches = positions.map((p) => noteAt(p.string, p.fret).pitch) as [number, number, number];
            pitches.forEach((pitch, slot) => expect(pitch % 12).toBe(tones[slot]?.pitchClass));
            // Lowering the top note an octave puts it between the other two: that is the closed triad.
            const middle = pitches[2] - 12;
            expect(middle).toBeGreaterThan(pitches[0]);
            expect(middle).toBeLessThan(pitches[1]);
            expect(pitches[1] - pitches[0]).toBeLessThan(12);
            checked++;
          }
        }
      }
    }
    expect(checked).toBeGreaterThan(1440);
  });

  it('only lacks major with flat fifth in root position on 5-3-2, even on 24 frets', () => {
    const missing = new Set<string>();
    for (const strings of OPEN_TRIAD_STRING_SETS) {
      for (const quality of PRACTICE_QUALITIES) {
        for (let root = 0; root < 12; root++) {
          const found = openTriadShapes(root, quality, strings, 24).map((shape) => shape.inversion);
          for (const inversion of PRACTICE_INVERSIONS) {
            if (!found.includes(inversion)) missing.add(`${strings.map((s) => 6 - s).join('-')} ${quality} ${inversion}`);
          }
        }
      }
    }
    expect([...missing]).toEqual(['5-3-2 majb5 root']);
  });

  it('gives nothing for strings outside the list', () => {
    expect(openTriadShapes(0, 'maj', [0, 1, 2], 24)).toEqual([]);
    expect(openTriadShapes(0, 'maj', [0, 1, 5], 24)).toEqual([]);
  });
});
