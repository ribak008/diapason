import { describe, expect, it } from 'vitest';
import { noteAt } from './fretboard';
import { PitchClass, noteName, preferredNoteName } from './notes';
import {
  DEFAULT_SETTINGS,
  MAX_BASS_FRET,
  MAX_PRACTICE_FRET,
  MAX_TRIAD_SPAN,
  PRACTICE_INVERSIONS,
  PRACTICE_QUALITIES,
  PracticeInversion,
  PracticeQuality,
  answerFor,
  buildPrompt,
  generatePrompt,
  isPlayable,
  rootNameFor,
  triadVoicing,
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
    // Only first inversion keeps the highest string playable: a second inversion rooted there has no voicing.
    const settings = { qualities: PRACTICE_QUALITIES, inversions: ['first'] } as const;
    const prompt = generatePrompt(settings, sequence([0.9999999, 0.9999999, 0.9999999, 0.9999999]));
    expect(prompt.stringNumber).toBe(1);
    expect(prompt.fret).toBe(MAX_PRACTICE_FRET);
    expect(MAX_PRACTICE_FRET).toBe(11);
    expect(prompt.quality).toBe('majb5');
    expect(prompt.inversion).toBe('first');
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
    [0, 5, 'maj', 'first', false], // first inversion needs two higher strings AND one lower: the set would start below string 6
    [1, 0, 'maj', 'first', false], // same reason, rooted on string 5
    [1, 5, 'maj', 'second', true], // bass A on string 6, root D on string 5, F# on string 4
    [1, 0, 'maj', 'second', false], // the only rising voicing spans 11 frets, over the cap
    [0, 0, 'maj', 'root', false], // E major from the open low E needs frets 0, 11, 9
    [4, 3, 'dim', 'first', true], // set F, Ab, D on strings 4, 3 and 2
    [5, 0, 'maj', 'root', false], // root position needs two higher strings
    [4, 2, 'min', 'root', false],
    [5, 7, 'aug', 'second', false], // second inversion needs one higher string
    [0, 0, 'maj', 'second', false], // second inversion needs one lower string
    [3, 6, 'maj', 'root', true], // the worked example of the spec
  ] as const)('buildPrompt(%i, %i, %s, %s) -> %s', (string, fret, quality, inversion, expected) => {
    expect(isPlayable(buildPrompt(string, fret, quality, inversion))).toBe(expected);
  });

  it('equals "a voicing exists" for every string, fret, quality and inversion', () => {
    for (let stringIndex = 0; stringIndex < 6; stringIndex++) {
      for (let fret = 0; fret <= MAX_PRACTICE_FRET; fret++) {
        for (const quality of PRACTICE_QUALITIES) {
          for (const inversion of PRACTICE_INVERSIONS) {
            const prompt = buildPrompt(stringIndex, fret, quality, inversion);
            expect(isPlayable(prompt)).toBe(triadVoicing(prompt) !== undefined);
          }
        }
      }
    }
  });

  it('never accepts root position with the root on strings 2 and 1 (indexes 4 and 5)', () => {
    for (let stringIndex = 4; stringIndex < 6; stringIndex++) {
      for (let fret = 0; fret <= MAX_PRACTICE_FRET; fret++) {
        for (const quality of PRACTICE_QUALITIES) {
          expect(isPlayable(buildPrompt(stringIndex, fret, quality, 'root')), `${quality} ${stringIndex} ${fret}`).toBe(false);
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

describe('triadVoicing', () => {
  // Tone indexes (into chord.tones = [root, third, fifth]) from the lowest string to the highest.
  const TONE_ORDER: Record<PracticeInversion, readonly number[]> = {
    root: [0, 1, 2],
    first: [1, 2, 0],
    second: [2, 0, 1],
  };
  const pos = (string: number, fret: number) => ({ string, fret });

  it('finds the spec example: root position with the root on string 3 (index 3) fret 6', () => {
    // That pitch class is C#/Db; the app spells the root Db, which does not change the positions.
    expect(triadVoicing(buildPrompt(3, 6, 'maj', 'root'))).toEqual([pos(3, 6), pos(4, 6), pos(5, 4)]);
  });

  it.each([
    ['maj', 'root', [pos(1, 5), pos(2, 4), pos(3, 2)]], // D F# A
    ['maj', 'second', [pos(0, 5), pos(1, 5), pos(2, 4)]], // A D F#
    ['min', 'root', [pos(1, 5), pos(2, 3), pos(3, 2)]], // D F A
    ['min', 'second', [pos(0, 5), pos(1, 5), pos(2, 3)]], // A D F
    ['dim', 'root', [pos(1, 5), pos(2, 3), pos(3, 1)]], // D F Ab
    ['dim', 'second', [pos(0, 4), pos(1, 5), pos(2, 3)]], // Ab D F
    ['aug', 'root', [pos(1, 5), pos(2, 4), pos(3, 3)]], // D F# A#
    ['aug', 'second', [pos(0, 6), pos(1, 5), pos(2, 4)]], // A# D F#
    ['majb5', 'root', [pos(1, 5), pos(2, 4), pos(3, 1)]], // D F# Ab
    ['majb5', 'second', [pos(0, 4), pos(1, 5), pos(2, 4)]], // Ab D F#
  ] as const)('voices D %s (%s) with the root on string 5, fret 5', (quality, inversion, expected) => {
    expect(triadVoicing(buildPrompt(1, 5, quality, inversion))).toEqual(expected);
  });

  it.each([
    ['maj', [pos(1, 9), pos(2, 7), pos(3, 7)]], // F# A D
    ['min', [pos(1, 8), pos(2, 7), pos(3, 7)]], // F A D
    ['dim', [pos(1, 8), pos(2, 6), pos(3, 7)]], // F Ab D
    ['aug', [pos(1, 9), pos(2, 8), pos(3, 7)]], // F# A# D
    ['majb5', [pos(1, 9), pos(2, 6), pos(3, 7)]], // F# Ab D
  ] as const)('voices D %s in first inversion with the root on string 3, fret 7', (quality, expected) => {
    expect(triadVoicing(buildPrompt(3, 7, quality, 'first'))).toEqual(expected);
  });

  it('matches tones by pitch class, so a double-accidental spelling (E# in C#(b5)) still resolves', () => {
    const prompt = buildPrompt(1, 4, 'majb5', 'second'); // C#(b5): C# E# G, G in the bass
    expect(answerFor(prompt).chord.tones.map((t) => t.note)).toEqual(['C#', 'E#', 'G']);
    expect(triadVoicing(prompt)).toEqual([pos(0, 3), pos(1, 4), pos(2, 3)]); // G, C#, E# (sounds as F)
  });

  it('counts an open string as fret 0 when it keeps the span small (G major open shape)', () => {
    expect(triadVoicing(buildPrompt(0, 3, 'maj', 'root'))).toEqual([pos(0, 3), pos(1, 2), pos(2, 0)]);
  });

  it('considers fret 12 for the non-root strings', () => {
    // The third on the low E string is fret 0 (span 10) or fret 12 (span 2).
    expect(triadVoicing(buildPrompt(2, 10, 'maj', 'first'))).toEqual([pos(0, 12), pos(1, 10), pos(2, 10)]);
  });

  it('caps the span at four frets (five counted inclusively)', () => {
    expect(MAX_TRIAD_SPAN).toBe(4);
    // D diminished and D(b5) root position span exactly 4 (frets 5, 3, 1) and are kept.
    expect(triadVoicing(buildPrompt(1, 5, 'dim', 'root'))).toEqual([pos(1, 5), pos(2, 3), pos(3, 1)]);
    expect(triadVoicing(buildPrompt(1, 5, 'majb5', 'root'))).toEqual([pos(1, 5), pos(2, 4), pos(3, 1)]);
  });

  it.each([
    [0, 0, 'maj', 'root'], // E major from the open low E: 0 / 11 / 9
    [2, 1, 'maj', 'root'], // 1 / 0 / 11
    [1, 0, 'maj', 'second'], // 0 / 0 / 11
  ] as const)('rejects the wide voicing of buildPrompt(%i, %i, %s, %s)', (string, fret, quality, inversion) => {
    expect(triadVoicing(buildPrompt(string, fret, quality, inversion))).toBeUndefined();
  });

  it('returns undefined when the string set does not fit on the neck', () => {
    const noVoicing = (stringNumber: number, fret: number, quality: PracticeQuality, inversion: PracticeInversion) =>
      triadVoicing(buildPrompt(6 - stringNumber, fret, quality, inversion));
    for (let fret = 0; fret <= MAX_PRACTICE_FRET; fret++) {
      for (const quality of PRACTICE_QUALITIES) {
        for (const stringNumber of [1, 2]) expect(noVoicing(stringNumber, fret, quality, 'root')).toBeUndefined();
        for (const stringNumber of [5, 6]) expect(noVoicing(stringNumber, fret, quality, 'first')).toBeUndefined();
        for (const stringNumber of [1, 6]) expect(noVoicing(stringNumber, fret, quality, 'second')).toBeUndefined();
      }
    }
  });

  it('returns a closed triad whenever one exists: adjacent strings, rising pitch, right tones, root in place, span within the cap', () => {
    for (let stringIndex = 0; stringIndex < 6; stringIndex++) {
      for (let fret = 0; fret <= MAX_PRACTICE_FRET; fret++) {
        for (const quality of PRACTICE_QUALITIES) {
          for (const inversion of PRACTICE_INVERSIONS) {
            const prompt = buildPrompt(stringIndex, fret, quality, inversion);
            const voicing = triadVoicing(prompt);
            if (!voicing) continue;
            const where = `${quality} ${inversion} string index ${stringIndex} fret ${fret}`;
            const { chord, bass } = answerFor(prompt);
            expect(voicing, where).toHaveLength(3);
            const frets = voicing.map((p) => p.fret);
            expect(Math.max(...frets) - Math.min(...frets), where).toBeLessThanOrEqual(MAX_TRIAD_SPAN);
            const notes = voicing.map((p) => noteAt(p.string, p.fret));
            voicing.forEach((p, slot) => {
              expect(p.fret, where).toBeGreaterThanOrEqual(0);
              expect(p.fret, where).toBeLessThanOrEqual(MAX_BASS_FRET);
              const tone = chord.tones[TONE_ORDER[inversion][slot] as number];
              expect(notes[slot]?.pitchClass, where).toBe(tone?.pitchClass);
              if (slot > 0) {
                expect(p.string, where).toBe((voicing[slot - 1]?.string as number) + 1);
                expect(notes[slot]?.pitch as number, where).toBeGreaterThan(notes[slot - 1]?.pitch as number);
              }
            });
            expect(notes[0]?.pitchClass, where).toBe(bass.pitchClass);
            expect(voicing.filter((p) => p.string === stringIndex), where).toEqual([{ string: stringIndex, fret }]);
          }
        }
      }
    }
  });

  // Pins how many of the 72 prompts per quality and inversion have a voicing, so a rule change is noticed.
  it.each([
    ['maj', 38, 45, 45],
    ['min', 38, 47, 41],
    ['dim', 34, 43, 41],
    ['aug', 42, 46, 45],
    ['majb5', 34, 41, 43],
  ] as const)('%s has %i / %i / %i playable prompts (root, first, second)', (quality, root, first, second) => {
    const count = (inversion: PracticeInversion) => {
      let playable = 0;
      for (let stringIndex = 0; stringIndex < 6; stringIndex++) {
        for (let fret = 0; fret <= MAX_PRACTICE_FRET; fret++) {
          if (isPlayable(buildPrompt(stringIndex, fret, quality, inversion))) playable++;
        }
      }
      return playable;
    };
    expect([count('root'), count('first'), count('second')]).toEqual([root, first, second]);
  });
});

describe('generatePrompt and voicings', () => {
  it('never returns a prompt without a voicing, with fixed and constant random sources', () => {
    for (const r of [0, 0.1, 0.5, 0.9, 0.9999999]) {
      const prompt = generatePrompt(DEFAULT_SETTINGS, () => r);
      expect(triadVoicing(prompt), `constant ${r}`).toBeDefined();
      const other = generatePrompt(DEFAULT_SETTINGS, () => r, prompt);
      expect(triadVoicing(other), `constant ${r}, second`).toBeDefined();
    }
    for (const quality of PRACTICE_QUALITIES) {
      for (const inversion of PRACTICE_INVERSIONS) {
        const settings = { qualities: [quality], inversions: [inversion] } as const;
        for (const r of [0, 0.5, 0.9999999]) {
          const first = generatePrompt(settings, () => r);
          expect(triadVoicing(first), `${quality} ${inversion} ${r}`).toBeDefined();
          expect(triadVoicing(generatePrompt(settings, () => r, first)), `${quality} ${inversion} ${r}, second`).toBeDefined();
        }
      }
    }
  });
});
