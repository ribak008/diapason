import { describe, expect, it } from 'vitest';
import { noteAt } from './fretboard';
import { preferredNoteName } from './notes';
import {
  DEFAULT_SETTINGS,
  MAX_PRACTICE_FRET,
  PRACTICE_INVERSIONS,
  PRACTICE_QUALITIES,
  PracticeInversion,
  PracticeQuality,
  answerFor,
  buildPrompt,
  generatePrompt,
} from './practice';

/** A random source that returns the given values in a loop. */
const sequence = (values: readonly number[]) => {
  let i = 0;
  return () => values[i++ % values.length] as number;
};

describe('generatePrompt', () => {
  it('turns fixed random values into the expected prompt', () => {
    // string index floor(0.25*6)=1 (A), fret floor(0.423*13)=5, quality index 0, inversion index 0
    const prompt = generatePrompt(DEFAULT_SETTINGS, sequence([0.25, 0.423, 0, 0]));
    expect(prompt).toEqual({
      stringNumber: 5,
      stringIndex: 1,
      openNote: 'A',
      fret: 5,
      note: 'D',
      quality: 'maj',
      inversion: 'root',
    });
  });

  it('picks the quality and the inversion from the enabled pools', () => {
    // string index 4 (B), fret 3 (D), quality index floor(0.5*5)=2 (dim), inversion index floor(0.4*3)=1 (first)
    const prompt = generatePrompt(DEFAULT_SETTINGS, sequence([0.75, 0.269, 0.5, 0.4]));
    expect(prompt).toMatchObject({
      stringNumber: 2,
      openNote: 'B',
      fret: 3,
      note: 'D',
      quality: 'dim',
      inversion: 'first',
    });
  });

  it('respects restricted settings', () => {
    const settings = { qualities: ['aug'], inversions: ['second'] } as const;
    for (const r of [0, 0.3, 0.6, 0.99]) {
      const prompt = generatePrompt(settings, sequence([r, r, r, r]));
      expect(prompt.quality).toBe('aug');
      expect(prompt.inversion).toBe('second');
    }
  });

  it('stays inside strings 1-6 and frets 0-12 even for random values near 1', () => {
    const prompt = generatePrompt(DEFAULT_SETTINGS, sequence([0.9999999, 0.9999999, 0.9999999, 0.9999999]));
    expect(prompt.stringNumber).toBe(1);
    expect(prompt.fret).toBe(MAX_PRACTICE_FRET);
    expect(prompt.quality).toBe('majb5');
    expect(prompt.inversion).toBe('second');
  });

  it('never repeats the previous prompt, even with a constant random source', () => {
    const constant = sequence([0.5]);
    const first = generatePrompt(DEFAULT_SETTINGS, constant);
    const second = generatePrompt(DEFAULT_SETTINGS, constant, first);
    expect(second).not.toEqual(first);
    expect(second.note).toBe(preferredNoteName(noteAt(second.stringIndex, second.fret).pitchClass));
  });

  it('throws when no quality or no inversion is enabled', () => {
    expect(() => generatePrompt({ qualities: [], inversions: ['root'] }, Math.random)).toThrow();
    expect(() => generatePrompt({ qualities: ['maj'], inversions: [] }, Math.random)).toThrow();
  });
});

describe('buildPrompt', () => {
  const NOTE_AT_OPEN = ['E', 'A', 'D', 'G', 'B', 'E'];

  it('is consistent with the fretboard for every string and fret', () => {
    for (let stringIndex = 0; stringIndex < 6; stringIndex++) {
      for (let fret = 0; fret <= MAX_PRACTICE_FRET; fret++) {
        const prompt = buildPrompt(stringIndex, fret, 'maj', 'root');
        expect(prompt.stringNumber).toBe(6 - stringIndex);
        expect(prompt.openNote).toBe(NOTE_AT_OPEN[stringIndex]);
        expect(prompt.note).toBe(preferredNoteName(noteAt(stringIndex, fret).pitchClass));
      }
    }
  });

  it('spells roots with flats, except F#', () => {
    expect(buildPrompt(1, 4, 'maj', 'root').note).toBe('Db'); // A string, fret 4
    expect(buildPrompt(5, 2, 'maj', 'root').note).toBe('F#'); // high E string, fret 2
  });
});

describe('answerFor', () => {
  const D = (quality: PracticeQuality, inversion: PracticeInversion) =>
    answerFor(buildPrompt(1, 5, quality, inversion)); // A string, fret 5 = D

  it.each([
    ['maj', 'D', ['D', 'F#', 'A']],
    ['min', 'Dm', ['D', 'F', 'A']],
    ['dim', 'Ddim', ['D', 'F', 'Ab']],
    ['aug', 'Daug', ['D', 'F#', 'A#']],
    ['majb5', 'D(b5)', ['D', 'F#', 'Ab']],
  ] as const)('builds the %s chord on D', (quality, name, notes) => {
    const { chord } = D(quality, 'root');
    expect(chord.name).toBe(name);
    expect(chord.tones.map((t) => t.note)).toEqual(notes);
  });

  it('puts the right tone in the bass for each inversion', () => {
    const expectedBass: Record<PracticeQuality, readonly [string, string, string]> = {
      maj: ['D', 'F#', 'A'],
      min: ['D', 'F', 'A'],
      dim: ['D', 'F', 'Ab'],
      aug: ['D', 'F#', 'A#'],
      majb5: ['D', 'F#', 'Ab'],
    };
    for (const quality of PRACTICE_QUALITIES) {
      PRACTICE_INVERSIONS.forEach((inversion, index) => {
        expect(D(quality, inversion).bass.note).toBe(expectedBass[quality][index]);
      });
    }
  });

  it('uses double accidentals when the spelling needs them', () => {
    expect(answerFor(buildPrompt(5, 2, 'aug', 'root')).chord.tones.map((t) => t.note)).toEqual([
      'F#',
      'A#',
      'C##',
    ]);
    expect(answerFor(buildPrompt(1, 4, 'majb5', 'second')).chord.tones.map((t) => t.note)).toEqual([
      'Db',
      'F',
      'Abb',
    ]);
    expect(answerFor(buildPrompt(1, 4, 'majb5', 'second')).bass.note).toBe('Abb');
  });

  it('answers every string, fret, quality and inversion with a three-note chord rooted on the prompt', () => {
    for (let stringIndex = 0; stringIndex < 6; stringIndex++) {
      for (let fret = 0; fret <= MAX_PRACTICE_FRET; fret++) {
        for (const quality of PRACTICE_QUALITIES) {
          for (const inversion of PRACTICE_INVERSIONS) {
            const prompt = buildPrompt(stringIndex, fret, quality, inversion);
            const { chord, bass } = answerFor(prompt);
            expect(chord.tones).toHaveLength(3);
            expect(chord.tones[0]?.note).toBe(prompt.note);
            expect(chord.tones).toContain(bass);
          }
        }
      }
    }
  });
});
