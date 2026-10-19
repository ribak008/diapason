import { describe, expect, it } from 'vitest';
import { CIRCLE_POSITIONS, KeyMode, getKey, modeName } from './keys';
import { parseNote } from './notes';

const MAJOR_NOTES: ReadonlyArray<readonly string[]> = [
  ['C', 'D', 'E', 'F', 'G', 'A', 'B'],
  ['G', 'A', 'B', 'C', 'D', 'E', 'F#'],
  ['D', 'E', 'F#', 'G', 'A', 'B', 'C#'],
  ['A', 'B', 'C#', 'D', 'E', 'F#', 'G#'],
  ['E', 'F#', 'G#', 'A', 'B', 'C#', 'D#'],
  ['B', 'C#', 'D#', 'E', 'F#', 'G#', 'A#'],
  ['F#', 'G#', 'A#', 'B', 'C#', 'D#', 'E#'],
  ['Db', 'Eb', 'F', 'Gb', 'Ab', 'Bb', 'C'],
  ['Ab', 'Bb', 'C', 'Db', 'Eb', 'F', 'G'],
  ['Eb', 'F', 'G', 'Ab', 'Bb', 'C', 'D'],
  ['Bb', 'C', 'D', 'Eb', 'F', 'G', 'A'],
  ['F', 'G', 'A', 'Bb', 'C', 'D', 'E'],
];

const MINOR_NOTES: ReadonlyArray<readonly string[]> = [
  ['A', 'B', 'C', 'D', 'E', 'F', 'G'],
  ['E', 'F#', 'G', 'A', 'B', 'C', 'D'],
  ['B', 'C#', 'D', 'E', 'F#', 'G', 'A'],
  ['F#', 'G#', 'A', 'B', 'C#', 'D', 'E'],
  ['C#', 'D#', 'E', 'F#', 'G#', 'A', 'B'],
  ['G#', 'A#', 'B', 'C#', 'D#', 'E', 'F#'],
  ['D#', 'E#', 'F#', 'G#', 'A#', 'B', 'C#'],
  ['Bb', 'C', 'Db', 'Eb', 'F', 'Gb', 'Ab'],
  ['F', 'G', 'Ab', 'Bb', 'C', 'Db', 'Eb'],
  ['C', 'D', 'Eb', 'F', 'G', 'Ab', 'Bb'],
  ['G', 'A', 'Bb', 'C', 'D', 'Eb', 'F'],
  ['D', 'E', 'F', 'G', 'A', 'Bb', 'C'],
];

const SIGNATURE_COUNTS = [0, 1, 2, 3, 4, 5, 6, 5, 4, 3, 2, 1];
const MODES: readonly KeyMode[] = ['major', 'minor'];

describe('getKey: notes', () => {
  it.each(CIRCLE_POSITIONS)('major position %i', (position) => {
    expect(getKey(position, 'major').notes).toEqual(MAJOR_NOTES[position]);
  });
  it.each(CIRCLE_POSITIONS)('minor position %i', (position) => {
    expect(getKey(position, 'minor').notes).toEqual(MINOR_NOTES[position]);
  });
  it('spells the keys that need unusual notes', () => {
    expect(getKey(6, 'major').notes).toContain('E#');
    expect(getKey(7, 'minor').notes).toContain('Gb');
    expect(getKey(6, 'minor').notes).toEqual(['D#', 'E#', 'F#', 'G#', 'A#', 'B', 'C#']);
  });
});

describe('getKey: identity', () => {
  it('names the tonic, the key and the tonic pitch class', () => {
    const g = getKey(1, 'major');
    expect(g.tonic).toBe('G');
    expect(g.name).toBe('G mayor');
    expect(g.tonicPitchClass).toBe(parseNote('G'));
    const eMinor = getKey(1, 'minor');
    expect(eMinor.name).toBe('E menor');
    expect(eMinor.tonicPitchClass).toBe(parseNote('E'));
  });
  it('carries an alternate name only at the three enharmonic positions', () => {
    expect(getKey(5, 'major').alternateName).toBe('Cb');
    expect(getKey(6, 'major').alternateName).toBe('Gb');
    expect(getKey(7, 'major').alternateName).toBe('C#');
    expect(getKey(5, 'minor').alternateName).toBe('Ab');
    expect(getKey(6, 'minor').alternateName).toBe('Eb');
    expect(getKey(7, 'minor').alternateName).toBe('A#');
    for (const position of [0, 1, 2, 3, 4, 8, 9, 10, 11]) {
      for (const mode of MODES) expect(getKey(position, mode).alternateName).toBeNull();
    }
  });
  it('keeps the primary spelling of the enharmonic tonics', () => {
    expect(getKey(5, 'major').tonic).toBe('B');
    expect(getKey(6, 'major').tonic).toBe('F#');
    expect(getKey(7, 'major').tonic).toBe('Db');
    expect(getKey(5, 'minor').tonic).toBe('G#');
    expect(getKey(6, 'minor').tonic).toBe('D#');
    expect(getKey(7, 'minor').tonic).toBe('Bb');
  });
});

describe('getKey: signature', () => {
  it.each(CIRCLE_POSITIONS)('position %i has the same signature in both modes', (position) => {
    for (const mode of MODES) {
      const { signature } = getKey(position, mode);
      expect(signature.count).toBe(SIGNATURE_COUNTS[position]);
      expect(signature.type).toBe(position === 0 ? 'none' : position <= 6 ? 'sharps' : 'flats');
      expect(signature.accidentals).toHaveLength(SIGNATURE_COUNTS[position] as number);
    }
  });
  it('lists accidentals in the standard order', () => {
    expect(getKey(0, 'major').signature.accidentals).toEqual([]);
    expect(getKey(1, 'major').signature.accidentals).toEqual(['F#']);
    expect(getKey(6, 'major').signature.accidentals).toEqual(['F#', 'C#', 'G#', 'D#', 'A#', 'E#']);
    expect(getKey(7, 'major').signature.accidentals).toEqual(['Bb', 'Eb', 'Ab', 'Db', 'Gb']);
    expect(getKey(11, 'major').signature.accidentals).toEqual(['Bb']);
  });
});

describe('getKey: neighbours', () => {
  it('finds the relative, dominant and subdominant of G major', () => {
    const g = getKey(1, 'major');
    expect(g.relative).toEqual({ position: 1, mode: 'minor', tonic: 'E' });
    expect(g.dominant).toEqual({ position: 2, mode: 'major', tonic: 'D' });
    expect(g.subdominant).toEqual({ position: 0, mode: 'major', tonic: 'C' });
  });
  it('wraps around the circle', () => {
    const c = getKey(0, 'major');
    expect(c.subdominant).toEqual({ position: 11, mode: 'major', tonic: 'F' });
    const f = getKey(11, 'major');
    expect(f.dominant).toEqual({ position: 0, mode: 'major', tonic: 'C' });
  });
  it('keeps the mode for minor keys: the V of E minor is B minor', () => {
    const e = getKey(1, 'minor');
    expect(e.relative).toEqual({ position: 1, mode: 'major', tonic: 'G' });
    expect(e.dominant).toEqual({ position: 2, mode: 'minor', tonic: 'B' });
    expect(e.subdominant).toEqual({ position: 0, mode: 'minor', tonic: 'A' });
  });
});

/** [relative, dominant, subdominant] tonics per circle position, written out by hand. */
const MAJOR_NEIGHBOURS: ReadonlyArray<readonly [string, string, string]> = [
  ['A', 'G', 'F'],
  ['E', 'D', 'C'],
  ['B', 'A', 'G'],
  ['F#', 'E', 'D'],
  ['C#', 'B', 'A'],
  ['G#', 'F#', 'E'],
  ['D#', 'C#', 'B'],
  ['Bb', 'Ab', 'Gb'],
  ['F', 'Eb', 'Db'],
  ['C', 'Bb', 'Ab'],
  ['G', 'F', 'Eb'],
  ['D', 'C', 'Bb'],
];

const MINOR_NEIGHBOURS: ReadonlyArray<readonly [string, string, string]> = [
  ['C', 'E', 'D'],
  ['G', 'B', 'A'],
  ['D', 'F#', 'E'],
  ['A', 'C#', 'B'],
  ['E', 'G#', 'F#'],
  ['B', 'D#', 'C#'],
  ['F#', 'A#', 'G#'],
  ['Db', 'F', 'Eb'],
  ['Ab', 'C', 'Bb'],
  ['Eb', 'G', 'F'],
  ['Bb', 'D', 'C'],
  ['F', 'A', 'G'],
];

describe('getKey: neighbour spelling at every position', () => {
  const tables = { major: MAJOR_NEIGHBOURS, minor: MINOR_NEIGHBOURS } as const;
  for (const mode of MODES) {
    it.each(CIRCLE_POSITIONS)(`${mode} position %i`, (position) => {
      const [relative, dominant, subdominant] = tables[mode][position] as readonly [
        string,
        string,
        string,
      ];
      const other: KeyMode = mode === 'major' ? 'minor' : 'major';
      const key = getKey(position, mode);
      expect(key.relative).toEqual({ position, mode: other, tonic: relative });
      expect(key.dominant).toEqual({ position: (position + 1) % 12, mode, tonic: dominant });
      expect(key.subdominant).toEqual({ position: (position + 11) % 12, mode, tonic: subdominant });
    });
  }
});

describe('getKey: invalid input', () => {
  it.each([-1, 12, 1.5, Number.NaN])('throws on position %s', (position) => {
    expect(() => getKey(position, 'major')).toThrow();
  });
});

describe('modeName', () => {
  it('names the two modes in Spanish', () => {
    expect(modeName('major')).toBe('mayor');
    expect(modeName('minor')).toBe('menor');
  });
});
