import { describe, expect, it } from 'vitest';
import { SCALES, getScale, scaleNotes, scalePitchClasses } from './scales';

const MAJOR: Record<number, string[]> = {
  0: ['C', 'D', 'E', 'F', 'G', 'A', 'B'],
  1: ['Db', 'Eb', 'F', 'Gb', 'Ab', 'Bb', 'C'],
  2: ['D', 'E', 'F#', 'G', 'A', 'B', 'C#'],
  3: ['Eb', 'F', 'G', 'Ab', 'Bb', 'C', 'D'],
  4: ['E', 'F#', 'G#', 'A', 'B', 'C#', 'D#'],
  5: ['F', 'G', 'A', 'Bb', 'C', 'D', 'E'],
  6: ['F#', 'G#', 'A#', 'B', 'C#', 'D#', 'E#'],
  7: ['G', 'A', 'B', 'C', 'D', 'E', 'F#'],
  8: ['Ab', 'Bb', 'C', 'Db', 'Eb', 'F', 'G'],
  9: ['A', 'B', 'C#', 'D', 'E', 'F#', 'G#'],
  10: ['Bb', 'C', 'D', 'Eb', 'F', 'G', 'A'],
  11: ['B', 'C#', 'D#', 'E', 'F#', 'G#', 'A#'],
};

const MINOR: Record<number, string[]> = {
  0: ['C', 'D', 'Eb', 'F', 'G', 'Ab', 'Bb'],
  1: ['C#', 'D#', 'E', 'F#', 'G#', 'A', 'B'],
  2: ['D', 'E', 'F', 'G', 'A', 'Bb', 'C'],
  3: ['Eb', 'F', 'Gb', 'Ab', 'Bb', 'Cb', 'Db'],
  4: ['E', 'F#', 'G', 'A', 'B', 'C', 'D'],
  5: ['F', 'G', 'Ab', 'Bb', 'C', 'Db', 'Eb'],
  6: ['F#', 'G#', 'A', 'B', 'C#', 'D', 'E'],
  7: ['G', 'A', 'Bb', 'C', 'D', 'Eb', 'F'],
  8: ['G#', 'A#', 'B', 'C#', 'D#', 'E', 'F#'],
  9: ['A', 'B', 'C', 'D', 'E', 'F', 'G'],
  10: ['Bb', 'C', 'Db', 'Eb', 'F', 'Gb', 'Ab'],
  11: ['B', 'C#', 'D', 'E', 'F#', 'G', 'A'],
};

describe('scale formulas', () => {
  const semis = (id: string) => getScale(id).semitones;
  it('defines the requested scales', () => {
    expect(semis('major')).toEqual([0, 2, 4, 5, 7, 9, 11]);
    expect(semis('natural-minor')).toEqual([0, 2, 3, 5, 7, 8, 10]);
    expect(semis('harmonic-minor')).toEqual([0, 2, 3, 5, 7, 8, 11]);
    expect(semis('melodic-minor')).toEqual([0, 2, 3, 5, 7, 9, 11]);
    expect(semis('dorian')).toEqual([0, 2, 3, 5, 7, 9, 10]);
    expect(semis('phrygian')).toEqual([0, 1, 3, 5, 7, 8, 10]);
    expect(semis('lydian')).toEqual([0, 2, 4, 6, 7, 9, 11]);
    expect(semis('mixolydian')).toEqual([0, 2, 4, 5, 7, 9, 10]);
    expect(semis('aeolian')).toEqual([0, 2, 3, 5, 7, 8, 10]);
    expect(semis('locrian')).toEqual([0, 1, 3, 5, 6, 8, 10]);
    expect(semis('ionian')).toEqual([0, 2, 4, 5, 7, 9, 11]);
    expect(semis('major-pentatonic')).toEqual([0, 2, 4, 7, 9]);
    expect(semis('minor-pentatonic')).toEqual([0, 3, 5, 7, 10]);
    expect(semis('blues')).toEqual([0, 3, 5, 6, 7, 10]);
  });
  it('has unique ids', () => {
    const ids = SCALES.map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
  it('throws for unknown ids', () => {
    expect(() => getScale('nope')).toThrow();
  });
});

describe('scaleNotes spelling', () => {
  for (let root = 0; root < 12; root++) {
    it(`major, root pitch class ${root}`, () => {
      expect(scaleNotes(root, getScale('major'))).toEqual(MAJOR[root]);
    });
    it(`natural minor, root pitch class ${root}`, () => {
      expect(scaleNotes(root, getScale('natural-minor'))).toEqual(MINOR[root]);
    });
  }
  it('spells F major with Bb, not A#', () => {
    expect(scaleNotes('F', getScale('major'))).toContain('Bb');
    expect(scaleNotes('F', getScale('major'))).not.toContain('A#');
  });
  it('honors an explicit root spelling', () => {
    expect(scaleNotes('Gb', getScale('major'))).toEqual(['Gb', 'Ab', 'Bb', 'Cb', 'Db', 'Eb', 'F']);
    expect(scaleNotes('C#', getScale('major'))).toEqual(['C#', 'D#', 'E#', 'F#', 'G#', 'A#', 'B#']);
  });
  it('spells lydian with a natural 4th letter (F lydian has B)', () => {
    expect(scaleNotes('F', getScale('lydian'))).toEqual(['F', 'G', 'A', 'B', 'C', 'D', 'E']);
  });
  it('spells harmonic and melodic minor', () => {
    expect(scaleNotes('A', getScale('harmonic-minor'))).toEqual(['A', 'B', 'C', 'D', 'E', 'F', 'G#']);
    expect(scaleNotes('A', getScale('melodic-minor'))).toEqual(['A', 'B', 'C', 'D', 'E', 'F#', 'G#']);
  });
  it('spells pentatonics and blues', () => {
    expect(scaleNotes('A', getScale('minor-pentatonic'))).toEqual(['A', 'C', 'D', 'E', 'G']);
    expect(scaleNotes('C', getScale('major-pentatonic'))).toEqual(['C', 'D', 'E', 'G', 'A']);
    expect(scaleNotes('C', getScale('blues'))).toEqual(['C', 'Eb', 'F', 'Gb', 'G', 'Bb']);
    expect(scaleNotes('A', getScale('blues'))).toEqual(['A', 'C', 'D', 'Eb', 'E', 'G']);
  });
  it('falls back to simple spelling instead of double accidentals', () => {
    const notes = scaleNotes('G#', getScale('major'));
    expect(notes).toHaveLength(7);
    expect(notes.every((n) => !/(##|bb)/.test(n))).toBe(true);
  });
  it('rejects invalid roots', () => {
    expect(() => scaleNotes('H', getScale('major'))).toThrow();
  });
});

describe('scalePitchClasses', () => {
  it('returns pitch classes from the root', () => {
    expect(scalePitchClasses(2, getScale('major'))).toEqual([2, 4, 6, 7, 9, 11, 1]);
    expect(scalePitchClasses('A', getScale('minor-pentatonic'))).toEqual([9, 0, 2, 4, 7]);
  });
  it('has 5 notes for the minor pentatonic', () => {
    expect(scalePitchClasses(9, getScale('minor-pentatonic'))).toHaveLength(5);
  });
});

describe('scale names', () => {
  it('are in Spanish, in the same order as the ids', () => {
    expect(SCALES.map((s) => [s.id, s.name])).toEqual([
      ['major', 'Mayor'],
      ['natural-minor', 'Menor natural'],
      ['harmonic-minor', 'Menor armónica'],
      ['melodic-minor', 'Menor melódica'],
      ['ionian', 'Jónico'],
      ['dorian', 'Dórico'],
      ['phrygian', 'Frigio'],
      ['lydian', 'Lidio'],
      ['mixolydian', 'Mixolidio'],
      ['aeolian', 'Eolio'],
      ['locrian', 'Locrio'],
      ['major-pentatonic', 'Pentatónica mayor'],
      ['minor-pentatonic', 'Pentatónica menor'],
      ['blues', 'Blues'],
    ]);
  });
});
