import { describe, expect, it } from 'vitest';
import { buildChord, getDegrees } from './harmony';
import { CIRCLE_POSITIONS, KeyMode, getKey } from './keys';
import { parseNote } from './notes';

const MODES: readonly KeyMode[] = ['major', 'minor'];

const MAJOR_TRIADS = ['maj', 'min', 'min', 'maj', 'maj', 'min', 'dim'];
const MAJOR_SEVENTHS = ['maj7', 'm7', 'm7', 'maj7', '7', 'm7', 'm7b5'];
const MINOR_TRIADS = ['min', 'dim', 'maj', 'min', 'min', 'maj', 'maj'];
const MINOR_SEVENTHS = ['m7', 'm7b5', 'maj7', 'm7', 'm7', 'maj7', '7'];

describe('buildChord', () => {
  it('builds a dominant seventh on a spelled root', () => {
    const chord = buildChord('G', '7');
    expect(chord.name).toBe('G7');
    expect(chord.quality).toBe('7');
    expect(chord.root).toBe('G');
    expect(chord.rootPitchClass).toBe(parseNote('G'));
    expect(chord.tones.map((t) => t.note)).toEqual(['G', 'B', 'D', 'F']);
    expect(chord.tones.map((t) => t.degree)).toEqual(['1', '3', '5', 'b7']);
    expect(chord.tones.map((t) => t.interval)).toEqual(['J1', 'M3', 'J5', 'm7']);
  });

  it('orders extensions by degree number (C9 lists the 9th last)', () => {
    const chord = buildChord('C', '9');
    expect(chord.tones.map((t) => t.note)).toEqual(['C', 'E', 'G', 'Bb', 'D']);
    expect(chord.tones.map((t) => t.degree)).toEqual(['1', '3', '5', 'b7', '9']);
  });

  it('spells the sharp 11th on its own letter', () => {
    const chord = buildChord('F', 'maj7#11');
    expect(chord.name).toBe('Fmaj7#11');
    expect(chord.tones.map((t) => t.note)).toEqual(['F', 'A', 'C', 'E', 'B']);
    expect(chord.tones.map((t) => t.degree)).toEqual(['1', '3', '5', '7', '#11']);
    expect(chord.tones[4]?.interval).toBe('aug11');
  });

  it('uses aug and dis for altered tones', () => {
    const aug = buildChord('G', 'aug');
    expect(aug.tones.map((t) => t.note)).toEqual(['G', 'B', 'D#']);
    expect(aug.tones.map((t) => t.interval)).toEqual(['J1', 'M3', 'aug5']);
    const dim7 = buildChord('C#', 'dim7');
    expect(dim7.tones.map((t) => t.note)).toEqual(['C#', 'E', 'G', 'Bb']);
    expect(dim7.tones.map((t) => t.interval)).toEqual(['J1', 'm3', 'dis5', 'dis7']);
  });

  it('keeps the chord root first and spelled as given', () => {
    const chord = buildChord('E#', 'dim');
    expect(chord.tones[0]).toMatchObject({ note: 'E#', degree: '1', interval: 'J1' });
    expect(chord.tones.map((t) => t.note)).toEqual(['E#', 'G#', 'B']);
  });

  it('throws on an unknown quality', () => {
    expect(() => buildChord('C', 'nope')).toThrow(/Unknown chord quality/);
  });
});

describe('getDegrees: C major', () => {
  const degrees = getDegrees(0, 'major');
  it('lists numerals, notes, intervals and functions', () => {
    expect(degrees.map((d) => d.numeral)).toEqual(['I', 'ii', 'iii', 'IV', 'V', 'vi', 'vii°']);
    expect(degrees.map((d) => d.note)).toEqual(['C', 'D', 'E', 'F', 'G', 'A', 'B']);
    expect(degrees.map((d) => d.interval)).toEqual(['J1', 'M2', 'M3', 'J4', 'J5', 'M6', 'M7']);
    expect(degrees.map((d) => d.function)).toEqual([
      'tonic',
      'subdominant',
      'tonic',
      'subdominant',
      'dominant',
      'tonic',
      'dominant',
    ]);
  });
});

describe('getDegrees: A minor', () => {
  const degrees = getDegrees(0, 'minor');
  it('lists numerals, notes, intervals and functions', () => {
    expect(degrees.map((d) => d.numeral)).toEqual(['i', 'ii°', 'III', 'iv', 'v', 'VI', 'VII']);
    expect(degrees.map((d) => d.note)).toEqual(['A', 'B', 'C', 'D', 'E', 'F', 'G']);
    expect(degrees.map((d) => d.interval)).toEqual(['J1', 'M2', 'm3', 'J4', 'J5', 'm6', 'm7']);
    expect(degrees.map((d) => d.function)).toEqual([
      'tonic',
      'subdominant',
      'tonic',
      'subdominant',
      'dominant',
      'tonic',
      'dominant',
    ]);
  });
});

const NAMES: ReadonlyArray<
  readonly [string, number, KeyMode, readonly string[], readonly string[]]
> = [
  ['C major', 0, 'major', ['C', 'Dm', 'Em', 'F', 'G', 'Am', 'Bdim'], ['Cmaj7', 'Dm7', 'Em7', 'Fmaj7', 'G7', 'Am7', 'Bm7b5']],
  ['G major', 1, 'major', ['G', 'Am', 'Bm', 'C', 'D', 'Em', 'F#dim'], ['Gmaj7', 'Am7', 'Bm7', 'Cmaj7', 'D7', 'Em7', 'F#m7b5']],
  ['F# major', 6, 'major', ['F#', 'G#m', 'A#m', 'B', 'C#', 'D#m', 'E#dim'], ['F#maj7', 'G#m7', 'A#m7', 'Bmaj7', 'C#7', 'D#m7', 'E#m7b5']],
  ['A minor', 0, 'minor', ['Am', 'Bdim', 'C', 'Dm', 'Em', 'F', 'G'], ['Am7', 'Bm7b5', 'Cmaj7', 'Dm7', 'Em7', 'Fmaj7', 'G7']],
  ['D# minor', 6, 'minor', ['D#m', 'E#dim', 'F#', 'G#m', 'A#m', 'B', 'C#'], ['D#m7', 'E#m7b5', 'F#maj7', 'G#m7', 'A#m7', 'Bmaj7', 'C#7']],
];

describe('getDegrees: diatonic chord names', () => {
  it.each(NAMES)('%s', (_label, position, mode, triads, sevenths) => {
    const degrees = getDegrees(position, mode);
    expect(degrees.map((d) => d.triad.name)).toEqual(triads);
    expect(degrees.map((d) => d.seventh.name)).toEqual(sevenths);
  });
});

describe('getDegrees: all 24 keys', () => {
  it.each(CIRCLE_POSITIONS)('position %i follows the mode pattern and stacks thirds', (position) => {
    for (const mode of MODES) {
      const degrees = getDegrees(position, mode);
      const key = getKey(position, mode);
      expect(degrees).toHaveLength(7);
      expect(degrees.map((d) => d.triad.quality)).toEqual(
        mode === 'major' ? MAJOR_TRIADS : MINOR_TRIADS,
      );
      expect(degrees.map((d) => d.seventh.quality)).toEqual(
        mode === 'major' ? MAJOR_SEVENTHS : MINOR_SEVENTHS,
      );
      degrees.forEach((d, i) => {
        expect(d.degree).toBe(i + 1);
        expect(d.note).toBe(key.notes[i]);
        expect(d.triad.tones.map((t) => t.note)).toEqual(
          [0, 2, 4].map((offset) => key.notes[(i + offset) % 7]),
        );
        expect(d.seventh.tones.map((t) => t.note)).toEqual(
          [0, 2, 4, 6].map((offset) => key.notes[(i + offset) % 7]),
        );
        for (const chord of [d.triad, d.seventh]) {
          for (const tone of chord.tones) expect(parseNote(tone.note)).toBe(tone.pitchClass);
        }
      });
    }
  });

  it.each([-1, 12, 1.5])('throws on position %s', (position) => {
    expect(() => getDegrees(position, 'major')).toThrow();
  });
});
