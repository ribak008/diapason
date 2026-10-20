import { describe, expect, it } from 'vitest';
import { noteAt } from './fretboard';
import { PitchClass, noteName, preferredNoteName } from './notes';
import {
  DEFAULT_SETTINGS,
  MAX_BASS_FRET,
  MAX_PRACTICE_FRET,
  PRACTICE_INVERSIONS,
  PRACTICE_QUALITIES,
  PracticeInversion,
  PracticeQuality,
  answerFor,
  buildPrompt,
  generatePrompt,
  isPlayable,
  rootNameFor,
} from './practice';

/** A random source that returns the given values in a loop. */
const sequence = (values: readonly number[]) => {
  let i = 0;
  return () => values[i++ % values.length] as number;
};

describe('generatePrompt', () => {
  it('turns fixed random values into the expected prompt', () => {
    // string index floor(0.25*6)=1 (A), fret floor(0.423*12)=5, quality index 0, inversion index 0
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

  it('stays inside strings 1-6 and frets 0-11 even for random values near 1', () => {
    const prompt = generatePrompt(DEFAULT_SETTINGS, sequence([0.9999999, 0.9999999, 0.9999999, 0.9999999]));
    expect(prompt.stringNumber).toBe(1);
    expect(prompt.fret).toBe(MAX_PRACTICE_FRET);
    expect(MAX_PRACTICE_FRET).toBe(11);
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

  it('falls back to a playable, different prompt that keeps the drawn quality and inversion', () => {
    const settings = { qualities: ['maj'], inversions: ['first'] } as const;
    const first = generatePrompt(settings, () => 0); // draws string index 0, which is never playable
    expect(isPlayable(first)).toBe(true);
    expect(first.quality).toBe('maj');
    expect(first.inversion).toBe('first');
    const second = generatePrompt(settings, () => 0, first);
    expect(isPlayable(second)).toBe(true);
    expect(second.quality).toBe('maj');
    expect(second.inversion).toBe('first');
    expect(second).not.toEqual(first);
  });

  it('only proposes playable prompts and never repeats the text of the previous one', () => {
    let state = 12345;
    const lcg = () => {
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
      return state / 4294967296;
    };
    const key = (p: ReturnType<typeof buildPrompt>) => `${p.stringNumber}-${p.note}-${p.quality}-${p.inversion}`;
    const qualities = new Set<string>();
    const inversions = new Set<string>();
    let previous = generatePrompt(DEFAULT_SETTINGS, lcg);
    for (let i = 0; i < 3000; i++) {
      const prompt = generatePrompt(DEFAULT_SETTINGS, lcg, previous);
      expect(isPlayable(prompt)).toBe(true);
      expect(prompt).not.toEqual(previous);
      expect(key(prompt)).not.toBe(key(previous));
      qualities.add(prompt.quality);
      inversions.add(prompt.inversion);
      previous = prompt;
    }
    expect(qualities.size).toBe(PRACTICE_QUALITIES.length);
    expect(inversions.size).toBe(PRACTICE_INVERSIONS.length);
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

  it('gives 12 distinct prompt texts per string across frets 0-11', () => {
    for (let stringIndex = 0; stringIndex < 6; stringIndex++) {
      const keys = new Set<string>();
      for (let fret = 0; fret <= MAX_PRACTICE_FRET; fret++) {
        const prompt = buildPrompt(stringIndex, fret, 'maj', 'root');
        keys.add(`${prompt.stringNumber}-${prompt.note}`);
      }
      expect(keys.size).toBe(12);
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
    const aug = buildPrompt(5, 2, 'aug', 'root'); // high E string, fret 2
    expect(aug.note).toBe('Gb');
    expect(answerFor(aug).chord.name).toBe('Gbaug');
    expect(answerFor(aug).chord.tones.map((t) => t.note)).toEqual(['Gb', 'Bb', 'D']);
    const flat5 = buildPrompt(1, 4, 'majb5', 'second'); // A string, fret 4
    expect(flat5.note).toBe('C#');
    expect(answerFor(flat5).chord.name).toBe('C#(b5)');
    expect(answerFor(flat5).chord.tones.map((t) => t.note)).toEqual(['C#', 'E#', 'G']);
    expect(answerFor(flat5).bass.note).toBe('G');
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

describe('isPlayable', () => {
  it.each([
    [0, 5, 'maj', 'first', false], // root A2, bass C# cannot sound lower
    [1, 0, 'maj', 'first', false],
    [1, 0, 'maj', 'second', true], // bass E2 on the low E string
    [4, 3, 'dim', 'first', true], // root D4, bass F can be F2
  ] as const)('buildPrompt(%i, %i, %s, %s) -> %s', (string, fret, quality, inversion, expected) => {
    expect(isPlayable(buildPrompt(string, fret, quality, inversion))).toBe(expected);
  });

  it('is always true for root position', () => {
    for (let stringIndex = 0; stringIndex < 6; stringIndex++) {
      for (let fret = 0; fret <= MAX_PRACTICE_FRET; fret++) {
        for (const quality of PRACTICE_QUALITIES) {
          expect(isPlayable(buildPrompt(stringIndex, fret, quality, 'root'))).toBe(true);
        }
      }
    }
  });

  it('keeps at least 20 of the 72 positions playable for every quality and inversion', () => {
    expect(MAX_BASS_FRET).toBe(12);
    for (const quality of PRACTICE_QUALITIES) {
      for (const inversion of PRACTICE_INVERSIONS) {
        let playable = 0;
        for (let stringIndex = 0; stringIndex < 6; stringIndex++) {
          for (let fret = 0; fret <= MAX_PRACTICE_FRET; fret++) {
            if (isPlayable(buildPrompt(stringIndex, fret, quality, inversion))) playable++;
          }
        }
        expect(playable, `${quality} ${inversion}`).toBeGreaterThanOrEqual(20);
      }
    }
  });
});

describe('rootNameFor', () => {
  it.each([
    [1, 'maj', 'Db'], [1, 'min', 'C#'], [1, 'dim', 'C#'], [1, 'aug', 'Db'], [1, 'majb5', 'C#'],
    [3, 'maj', 'Eb'], [3, 'min', 'Eb'], [3, 'dim', 'D#'], [3, 'aug', 'Eb'],
    [6, 'maj', 'F#'], [6, 'min', 'F#'], [6, 'dim', 'F#'], [6, 'aug', 'Gb'], [6, 'majb5', 'F#'],
    [8, 'maj', 'Ab'], [8, 'min', 'G#'], [8, 'dim', 'G#'], [8, 'aug', 'Ab'],
    [10, 'maj', 'Bb'], [10, 'min', 'Bb'], [10, 'dim', 'A#'], [10, 'aug', 'Bb'],
  ] as const)('spells pitch class %i as a %s root: %s', (pitchClass, quality, expected) => {
    expect(rootNameFor(pitchClass, quality)).toBe(expected);
  });

  it.each([0, 2, 4, 5, 7, 9, 11])('keeps the natural name for pitch class %i (major and minor)', (pc: PitchClass) => {
    expect(rootNameFor(pc, 'maj')).toBe(preferredNoteName(pc));
    expect(rootNameFor(pc, 'min')).toBe(preferredNoteName(pc));
    expect([noteName(pc, 'sharp'), noteName(pc, 'flat')]).toContain(rootNameFor(pc, 'maj'));
  });
});
