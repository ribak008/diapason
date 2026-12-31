import { describe, expect, it } from 'vitest';
import { FretPosition, noteAt } from './fretboard';
import { buildChord } from './harmony';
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
  PracticeSettings,
  TRIAD_STRING_SETS,
  TriadShape,
  answerFor,
  buildPrompt,
  checkAnswer,
  chordTriadShapes,
  compareTriadShapes,
  generatePrompt,
  isPlayable,
  promptStringSet,
  rootNameFor,
  triadShapes,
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
      layout: 'closed',
      strings: [1, 2, 3],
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
    const settings = { ...DEFAULT_SETTINGS, qualities: ['aug'], inversions: ['second'], stringSets: TRIAD_STRING_SETS } as const;
    for (const r of [0, 0.3, 0.6, 0.99]) {
      const prompt = generatePrompt(settings, sequence([r, r, r, r]));
      expect(prompt.quality).toBe('aug');
      expect(prompt.inversion).toBe('second');
    }
  });

  it('stays inside strings 1-6 and frets 0-11 even for random values near 1', () => {
    // Only first inversion keeps the highest string playable: a second inversion rooted there has no voicing.
    const settings = { ...DEFAULT_SETTINGS, qualities: PRACTICE_QUALITIES, inversions: ['first'], stringSets: TRIAD_STRING_SETS } as const;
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
    const settings = { ...DEFAULT_SETTINGS, qualities: ['maj'], inversions: ['first'], stringSets: TRIAD_STRING_SETS } as const;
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
    const stringSets = TRIAD_STRING_SETS;
    expect(() => generatePrompt({ ...DEFAULT_SETTINGS, qualities: [], inversions: ['root'], stringSets }, Math.random)).toThrow();
    expect(() => generatePrompt({ ...DEFAULT_SETTINGS, qualities: ['maj'], inversions: [], stringSets }, Math.random)).toThrow();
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
        const settings = { ...DEFAULT_SETTINGS, qualities: [quality], inversions: [inversion], stringSets: TRIAD_STRING_SETS } as const;
        for (const r of [0, 0.5, 0.9999999]) {
          const first = generatePrompt(settings, () => r);
          expect(triadVoicing(first), `${quality} ${inversion} ${r}`).toBeDefined();
          expect(triadVoicing(generatePrompt(settings, () => r, first)), `${quality} ${inversion} ${r}, second`).toBeDefined();
        }
      }
    }
  });
});

describe('triadVoicing (frozen behaviour)', () => {
  // A fingerprint of the voicing of all 1080 candidate prompts. It must not change when the enumeration is
  // refactored: it pins the tie-breaks (smaller span, then lower highest fret, then lower lowest fret).
  it('keeps the voicing of every candidate prompt exactly as it was', () => {
    const parts: string[] = [];
    for (let stringIndex = 0; stringIndex < 6; stringIndex++) {
      for (let fret = 0; fret <= MAX_PRACTICE_FRET; fret++) {
        for (const quality of PRACTICE_QUALITIES) {
          for (const inversion of PRACTICE_INVERSIONS) {
            const voicing = triadVoicing(buildPrompt(stringIndex, fret, quality, inversion));
            parts.push(voicing ? voicing.map((p) => `${p.string}:${p.fret}`).join('/') : '-');
          }
        }
      }
    }
    expect(parts).toHaveLength(1080);
    let hash = 0x811c9dc5; // FNV-1a over the joined text
    for (const char of parts.join(',')) {
      hash ^= char.charCodeAt(0);
      hash = Math.imul(hash, 0x01000193) >>> 0;
    }
    expect(hash.toString(16)).toBe('d7691719');
  });
});

describe('TRIAD_STRING_SETS', () => {
  it('lists the lowest core string of the four adjacent-string sets (6-5-4, 5-4-3, 4-3-2, 3-2-1)', () => {
    expect(TRIAD_STRING_SETS).toEqual([0, 1, 2, 3]);
  });
});

describe('triadShapes', () => {
  // Tone indexes (into chord.tones = [root, third, fifth]) from the lowest string to the highest.
  const TONE_ORDER: Record<PracticeInversion, readonly number[]> = {
    root: [0, 1, 2],
    first: [1, 2, 0],
    second: [2, 0, 1],
  };
  /** "first 12/10/10 E-G-C": inversion, frets from the lowest string up, note names. */
  const summary = (shapes: readonly TriadShape[]) =>
    shapes.map((s) => `${s.inversion} ${s.positions.map((p) => p.fret).join('/')} ${s.tones.map((t) => t.note).join('-')}`);
  const countOf = (shapes: readonly TriadShape[], inversion: PracticeInversion) =>
    shapes.filter((s) => s.inversion === inversion).length;

  it('returns the three inversions of C major on strings 6-5-4, in practice order', () => {
    expect(summary(triadShapes(0, 'maj', 0, 12))).toEqual([
      'root 8/7/5 C-E-G',
      'first 12/10/10 E-G-C',
      'second 3/3/2 G-C-E',
    ]);
  });

  it('puts the positions on three adjacent strings, lowest string first', () => {
    const [root] = triadShapes(0, 'maj', 0, 12);
    expect(root?.positions).toEqual([
      { string: 0, fret: 8 },
      { string: 1, fret: 7 },
      { string: 2, fret: 5 },
    ]);
    const onStringsThreeToOne = triadShapes(0, 'maj', 3, 12);
    expect(summary(onStringsThreeToOne)).toEqual(['root 5/5/3 C-E-G', 'first 9/8/8 E-G-C', 'second 0/1/0 G-C-E']);
    expect(onStringsThreeToOne[2]?.positions.map((p) => p.string)).toEqual([3, 4, 5]);
  });

  it.each([
    ['maj', ['root 5/4/2 D-F#-A', 'first 9/7/7 F#-A-D', 'second 12/12/11 A-D-F#']],
    ['min', ['root 5/3/2 D-F-A', 'first 8/7/7 F-A-D', 'second 12/12/10 A-D-F']],
    ['dim', ['root 5/3/1 D-F-Ab', 'first 8/6/7 F-Ab-D', 'second 11/12/10 Ab-D-F']],
    ['aug', ['root 5/4/3 D-F#-A#', 'first 9/8/7 F#-A#-D']],
    ['majb5', ['root 5/4/1 D-F#-Ab', 'first 9/6/7 F#-Ab-D', 'second 11/12/11 Ab-D-F#']],
  ] as const)('shapes D %s on strings 5-4-3 within 12 frets', (quality, expected) => {
    expect(summary(triadShapes(2, quality, 1, 12))).toEqual(expected);
  });

  it('spells the tones like Practice does (fewest accidentals)', () => {
    expect(triadShapes(1, 'maj', 0, 12)[0]?.tones.map((t) => t.note)).toEqual(['Db', 'F', 'Ab']);
    expect(triadShapes(1, 'min', 0, 12)[0]?.tones.map((t) => t.note)).toEqual(['C#', 'E', 'G#']);
    expect(triadShapes(6, 'aug', 0, 12)[0]?.tones.map((t) => t.note)).toEqual(['Gb', 'Bb', 'D']);
  });

  it('omits an inversion that has no shape within the frets, and finds it higher on 24 frets', () => {
    // F major on strings 6-5-4: the root position at the nut would be 1/0/10 (span 10).
    expect(summary(triadShapes(5, 'maj', 0, 12))).toEqual(['first 5/3/3 A-C-F', 'second 8/8/7 C-F-A']);
    expect(summary(triadShapes(5, 'maj', 0, 24))).toEqual([
      'root 13/12/10 F-A-C',
      'first 5/3/3 A-C-F',
      'first 17/15/15 A-C-F',
      'second 8/8/7 C-F-A',
      'second 20/20/19 C-F-A',
    ]);
  });

  it('repeats a shape an octave higher on 24 frets, ordered by the lowest fret within each inversion', () => {
    expect(summary(triadShapes(0, 'maj', 0, 24))).toEqual([
      'root 8/7/5 C-E-G',
      'root 20/19/17 C-E-G',
      'first 12/10/10 E-G-C',
      'first 24/22/22 E-G-C',
      'second 3/3/2 G-C-E',
      'second 15/15/14 G-C-E',
    ]);
  });

  it('keeps an all-open shape and its octave copies (E minor on strings 3-2-1, first inversion)', () => {
    expect(summary(triadShapes(4, 'min', 3, 12))).toEqual([
      'root 9/8/7 E-G-B',
      'first 0/0/0 G-B-E',
      'first 12/12/12 G-B-E',
      'second 4/5/3 B-E-G',
    ]);
    expect(countOf(triadShapes(4, 'min', 3, 24), 'first')).toBe(3);
  });

  it('returns nothing for a string set outside 0-3', () => {
    for (const lowestString of [-1, 4, 5, 1.5, Number.NaN]) {
      expect(triadShapes(0, 'maj', lowestString, 12), `set ${lowestString}`).toEqual([]);
    }
  });

  it('returns only valid closed triads: adjacent strings, rising pitch, right tone per slot, span within the cap, frets on the board', () => {
    for (const fretCount of [12, 24] as const) {
      for (let pitchClass = 0; pitchClass < 12; pitchClass++) {
        for (const quality of PRACTICE_QUALITIES) {
          const chord = buildChord(rootNameFor(pitchClass, quality), quality);
          for (const set of TRIAD_STRING_SETS) {
            const where = `${rootNameFor(pitchClass, quality)} ${quality} set ${set} frets ${fretCount}`;
            const positions = new Set<string>();
            let previousRank = -1;
            let previousLowest = -1;
            for (const shape of triadShapes(pitchClass, quality, set, fretCount)) {
              expect(shape.positions, where).toHaveLength(3);
              expect(shape.tones, where).toEqual(TONE_ORDER[shape.inversion].map((index) => chord.tones[index]));
              const frets = shape.positions.map((p) => p.fret);
              expect(Math.max(...frets) - Math.min(...frets), where).toBeLessThanOrEqual(MAX_TRIAD_SPAN);
              shape.positions.forEach((p, slot) => {
                expect(p.string, where).toBe(set + slot);
                expect(p.fret, where).toBeGreaterThanOrEqual(0);
                expect(p.fret, where).toBeLessThanOrEqual(fretCount);
                expect(noteAt(p.string, p.fret).pitchClass, where).toBe(shape.tones[slot]?.pitchClass);
                if (slot > 0) {
                  const below = shape.positions[slot - 1] as FretPosition;
                  expect(noteAt(p.string, p.fret).pitch, where).toBeGreaterThan(noteAt(below.string, below.fret).pitch);
                }
                const key = `${p.string}:${p.fret}`;
                expect(positions.has(key), `${where}: ${key} listed twice`).toBe(false);
                positions.add(key);
              });
              const rank = PRACTICE_INVERSIONS.indexOf(shape.inversion);
              const lowest = Math.min(...frets);
              expect(rank, where).toBeGreaterThanOrEqual(previousRank);
              if (rank === previousRank) expect(lowest, where).toBeGreaterThanOrEqual(previousLowest);
              previousRank = rank;
              previousLowest = lowest;
            }
          }
        }
      }
    }
  });

  it('contains, for every Practice prompt that has a voicing, that same voicing', () => {
    let checked = 0;
    for (let stringIndex = 0; stringIndex < 6; stringIndex++) {
      for (let fret = 0; fret <= MAX_PRACTICE_FRET; fret++) {
        for (const quality of PRACTICE_QUALITIES) {
          for (const inversion of PRACTICE_INVERSIONS) {
            const voicing = triadVoicing(buildPrompt(stringIndex, fret, quality, inversion));
            if (!voicing) continue;
            checked++;
            const lowestString = (voicing[0] as FretPosition).string;
            const shapes = triadShapes(noteAt(stringIndex, fret).pitchClass, quality, lowestString, 12);
            const where = `${quality} ${inversion} string index ${stringIndex} fret ${fret}`;
            expect(shapes.filter((s) => s.inversion === inversion).map((s) => s.positions), where).toContainEqual(voicing);
          }
        }
      }
    }
    expect(checked).toBe(623);
  });

  // Pins the shape counts of the 720 (root, quality, string set, inversion) combinations, so a rule change is noticed.
  it('has no shape for 58 combinations on 12 frets, none on 24, and two or more for 662 on 24', () => {
    const tally = { missing12: 0, missing24: 0, repeated12: 0, repeated24: 0 };
    for (let pitchClass = 0; pitchClass < 12; pitchClass++) {
      for (const quality of PRACTICE_QUALITIES) {
        for (const set of TRIAD_STRING_SETS) {
          const shapes12 = triadShapes(pitchClass, quality, set, 12);
          const shapes24 = triadShapes(pitchClass, quality, set, 24);
          for (const inversion of PRACTICE_INVERSIONS) {
            if (countOf(shapes12, inversion) === 0) tally.missing12++;
            if (countOf(shapes24, inversion) === 0) tally.missing24++;
            if (countOf(shapes12, inversion) >= 2) tally.repeated12++;
            if (countOf(shapes24, inversion) >= 2) tally.repeated24++;
          }
          // Every shape of the 12-fret board is also on the 24-fret board, with its copy one octave higher.
          const keys24 = new Set(shapes24.map((s) => `${s.inversion} ${s.positions.map((p) => p.fret).join('/')}`));
          for (const shape of shapes12) {
            const frets = shape.positions.map((p) => p.fret);
            expect(keys24.has(`${shape.inversion} ${frets.join('/')}`)).toBe(true);
            expect(keys24.has(`${shape.inversion} ${frets.map((fret) => fret + 12).join('/')}`)).toBe(true);
          }
        }
      }
    }
    expect(tally).toEqual({ missing12: 58, missing24: 0, repeated12: 2, repeated24: 662 });
  });
});

describe('string sets', () => {
  const ROOT_SLOT: Readonly<Record<PracticeInversion, number>> = { root: 0, first: 2, second: 1 };
  const everyPrompt = () => {
    const prompts: ReturnType<typeof buildPrompt>[] = [];
    for (let stringIndex = 0; stringIndex < 6; stringIndex++) {
      for (let fret = 0; fret <= MAX_PRACTICE_FRET; fret++) {
        for (const quality of PRACTICE_QUALITIES) {
          for (const inversion of PRACTICE_INVERSIONS) prompts.push(buildPrompt(stringIndex, fret, quality, inversion));
        }
      }
    }
    return prompts;
  };
  /** Every non-empty combination of the four string sets, in TRIAD_STRING_SETS order (15 in all). */
  const combinations = (): number[][] =>
    Array.from({ length: (1 << TRIAD_STRING_SETS.length) - 1 }, (_, index) =>
      TRIAD_STRING_SETS.filter((_set, bit) => (index + 1) & (1 << bit)),
    );
  /** Small deterministic generator (linear congruential), restarted for every call site. */
  const lcg = (seed: number) => {
    let state = seed;
    return () => {
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
      return state / 4294967296;
    };
  };

  it('enables the four string sets by default', () => {
    expect(DEFAULT_SETTINGS.stringSets).toEqual([0, 1, 2, 3]);
  });

  it.each([
    [1, 5, 'maj', 'root', 1], // D F# A on strings 5-4-3
    [1, 5, 'maj', 'second', 0], // A D F# on strings 6-5-4: the root sits on the middle string
    [3, 6, 'maj', 'root', 3], // the worked example of the practice spec, on strings 3-2-1
    [4, 3, 'dim', 'first', 2], // F Ab D on strings 4-3-2: the root sits on the highest string
    [0, 5, 'maj', 'first', undefined], // the set would start below string 6
    [0, 0, 'maj', 'root', undefined], // wide voicing, rejected
  ] as const)('promptStringSet(buildPrompt(%i, %i, %s, %s)) is %s', (string, fret, quality, inversion, expected) => {
    expect(promptStringSet(buildPrompt(string, fret, quality, inversion))).toBe(expected);
  });

  it('is the prompt string minus the root slot of its inversion, and undefined without a voicing', () => {
    let withSet = 0;
    for (const prompt of everyPrompt()) {
      const expected = isPlayable(prompt) ? prompt.stringIndex - ROOT_SLOT[prompt.inversion] : undefined;
      expect(promptStringSet(prompt), `${prompt.stringIndex} ${prompt.fret} ${prompt.quality} ${prompt.inversion}`).toBe(expected);
      if (expected !== undefined) withSet++;
    }
    expect(withSet).toBe(623);
  });

  it('has 152, 152, 160 and 159 playable prompts on the four string sets, and at least 8 of 12 for every type and inversion', () => {
    const perSet = [0, 0, 0, 0];
    const perKind = new Map<string, number[]>();
    for (const prompt of everyPrompt()) {
      const set = promptStringSet(prompt);
      if (set === undefined) continue;
      perSet[set] = (perSet[set] as number) + 1;
      const kind = `${prompt.quality} ${prompt.inversion}`;
      const counts = perKind.get(kind) ?? [0, 0, 0, 0];
      counts[set] = (counts[set] as number) + 1;
      perKind.set(kind, counts);
    }
    expect(perSet).toEqual([152, 152, 160, 159]);
    expect(perKind.size).toBe(15);
    for (const [kind, counts] of perKind) {
      for (const count of counts) expect(count, kind).toBeGreaterThanOrEqual(8);
    }
  });

  it('only returns prompts on an enabled string set, for every combination of sets, with fixed and constant random sources', () => {
    for (const stringSets of combinations()) {
      for (const quality of PRACTICE_QUALITIES) {
        for (const inversion of PRACTICE_INVERSIONS) {
          const settings: PracticeSettings = { ...DEFAULT_SETTINGS, qualities: [quality], inversions: [inversion], stringSets };
          for (const r of [0, 0.25, 0.5, 0.75, 0.9999999]) {
            const where = `sets ${stringSets.join(',')} ${quality} ${inversion} constant ${r}`;
            const first = generatePrompt(settings, () => r);
            expect(stringSets, where).toContain(promptStringSet(first));
            const second = generatePrompt(settings, () => r, first);
            expect(stringSets, `${where}, second`).toContain(promptStringSet(second));
            expect(second, `${where}, second`).not.toEqual(first);
          }
        }
      }
    }
  });

  it('only returns prompts on an enabled string set when drawing from every type and inversion', () => {
    for (const stringSets of combinations()) {
      const random = lcg(2026);
      let previous = generatePrompt({ ...DEFAULT_SETTINGS, stringSets }, random);
      for (let i = 0; i < 100; i++) {
        const prompt = generatePrompt({ ...DEFAULT_SETTINGS, stringSets }, random, previous);
        expect(stringSets, `sets ${stringSets.join(',')} draw ${i}`).toContain(promptStringSet(prompt));
        expect(prompt).not.toEqual(previous);
        previous = prompt;
      }
    }
  });

  it('reaches every enabled string set when several are enabled', () => {
    const random = lcg(99);
    const seen = new Set<number>();
    let previous = generatePrompt(DEFAULT_SETTINGS, random);
    for (let i = 0; i < 300; i++) {
      previous = generatePrompt(DEFAULT_SETTINGS, random, previous);
      seen.add(promptStringSet(previous) as number);
    }
    expect([...seen].sort()).toEqual([0, 1, 2, 3]);
  });

  it('throws when no string set is enabled', () => {
    expect(() => generatePrompt({ ...DEFAULT_SETTINGS, stringSets: [] }, Math.random)).toThrow();
  });
});

describe('checkAnswer', () => {
  const pos = (string: number, fret: number): FretPosition => ({ string, fret });
  // D major, root position, root on the A string (index 1) fret 5: D F# A on strings 5, 4 and 3.
  const prompt = buildPrompt(1, 5, 'maj', 'root');
  const ANSWER = [pos(1, 5), pos(2, 4), pos(3, 2)];
  const OCTAVE = [pos(1, 17), pos(2, 16), pos(3, 14)];

  it('accepts the voicing of the prompt on 12 and on 24 frets', () => {
    expect(triadVoicing(prompt)).toEqual(ANSWER);
    expect(checkAnswer(prompt, ANSWER, 12)).toEqual({ correct: true });
    expect(checkAnswer(prompt, ANSWER, 24)).toEqual({ correct: true });
  });

  it('does not depend on the order of the clicks', () => {
    const [a, b, c] = ANSWER as [FretPosition, FretPosition, FretPosition];
    for (const order of [[a, b, c], [a, c, b], [b, a, c], [b, c, a], [c, a, b], [c, b, a]]) {
      expect(checkAnswer(prompt, order, 12).correct).toBe(true);
    }
  });

  it('accepts the same shape one octave higher on 24 frets and rejects it on 12', () => {
    expect(checkAnswer(prompt, OCTAVE, 24).correct).toBe(true);
    expect(checkAnswer(prompt, OCTAVE, 12).correct).toBe(false);
  });

  it('rejects a mix of the two zones', () => {
    expect(checkAnswer(prompt, [pos(1, 5), pos(2, 16), pos(3, 14)], 24).correct).toBe(false);
  });

  it('rejects the right notes with the wrong bass note', () => {
    expect(checkAnswer(prompt, [pos(1, 9), pos(2, 7), pos(3, 7)], 12).correct).toBe(false); // F# A D, the first inversion
    expect(checkAnswer(prompt, [pos(0, 5), pos(1, 5), pos(2, 4)], 12).correct).toBe(false); // A D F#, the second inversion
  });

  it('rejects a valid triad whose root is not on the prompt string', () => {
    // D F# A on strings 6-5-4 (root on the low E string): a valid shape, but not the one asked for.
    expect(checkAnswer(prompt, [pos(0, 10), pos(1, 9), pos(2, 7)], 12).correct).toBe(false);
  });

  it('rejects a wrong note', () => {
    expect(checkAnswer(prompt, [pos(1, 5), pos(2, 4), pos(3, 3)], 12).correct).toBe(false); // A# instead of A
  });

  it('rejects a note on the wrong string', () => {
    expect(checkAnswer(prompt, [pos(1, 5), pos(2, 4), pos(4, 10)], 12).correct).toBe(false); // the A on the B string
  });

  it('rejects the right note names spread over a span wider than the cap', () => {
    expect(checkAnswer(prompt, [pos(1, 5), pos(2, 4), pos(3, 14)], 24).correct).toBe(false);
  });

  it('rejects fewer or more than three clicks and repeated positions', () => {
    const [root, third] = ANSWER as [FretPosition, FretPosition, FretPosition];
    expect(checkAnswer(prompt, [], 12).correct).toBe(false);
    expect(checkAnswer(prompt, ANSWER.slice(0, 2), 12).correct).toBe(false);
    expect(checkAnswer(prompt, [...ANSWER, pos(4, 2)], 12).correct).toBe(false);
    expect(checkAnswer(prompt, [...ANSWER, root], 12).correct).toBe(false);
    expect(checkAnswer(prompt, [root, root, third], 12).correct).toBe(false);
    expect(checkAnswer(prompt, [root, root, root], 12).correct).toBe(false);
  });

  it('wants an open string clicked at fret 0, and fret 12 only when the shape still fits', () => {
    const open = buildPrompt(0, 3, 'maj', 'root'); // G major: G B D on strings 6-5-4, frets 3 / 2 / 0
    expect(triadVoicing(open)).toEqual([pos(0, 3), pos(1, 2), pos(2, 0)]);
    expect(checkAnswer(open, [pos(0, 3), pos(1, 2), pos(2, 0)], 12).correct).toBe(true);
    expect(checkAnswer(open, [pos(0, 3), pos(1, 2), pos(2, 12)], 12).correct).toBe(false);
  });

  it('accepts both the open and the fret-12 shape when each of them is valid', () => {
    const allOpen = buildPrompt(3, 0, 'maj', 'second'); // D G B on the open D, G and B strings
    expect(checkAnswer(allOpen, [pos(2, 0), pos(3, 0), pos(4, 0)], 12).correct).toBe(true);
    expect(checkAnswer(allOpen, [pos(2, 12), pos(3, 12), pos(4, 12)], 12).correct).toBe(true);
    expect(checkAnswer(allOpen, [pos(2, 0), pos(3, 12), pos(4, 0)], 12).correct).toBe(false);
  });

  it('checks a prompt whose root sits on the highest string of its set', () => {
    const first = buildPrompt(4, 3, 'dim', 'first'); // F Ab D on strings 4-3-2, root D on the B string
    expect(checkAnswer(first, [pos(2, 3), pos(3, 1), pos(4, 3)], 12).correct).toBe(true);
    expect(checkAnswer(first, [pos(2, 15), pos(3, 13), pos(4, 15)], 24).correct).toBe(true);
    expect(checkAnswer(first, [pos(2, 3), pos(3, 1), pos(4, 15)], 24).correct).toBe(false);
  });

  it('never accepts a prompt whose string set does not exist', () => {
    const impossible = buildPrompt(0, 5, 'maj', 'first'); // the set would start below string 6
    expect(checkAnswer(impossible, [pos(0, 5), pos(1, 5), pos(2, 4)], 24).correct).toBe(false);
  });

  describe('consistency sweep over every playable prompt', () => {
    const playable = () => {
      const prompts: ReturnType<typeof buildPrompt>[] = [];
      for (let stringIndex = 0; stringIndex < 6; stringIndex++) {
        for (let fret = 0; fret <= MAX_PRACTICE_FRET; fret++) {
          for (const quality of PRACTICE_QUALITIES) {
            for (const inversion of PRACTICE_INVERSIONS) {
              const candidate = buildPrompt(stringIndex, fret, quality, inversion);
              if (isPlayable(candidate)) prompts.push(candidate);
            }
          }
        }
      }
      return prompts;
    };

    it('accepts the triadVoicing answer of every playable prompt, in any order, on 12 and on 24 frets', () => {
      const prompts = playable();
      expect(prompts).toHaveLength(623);
      for (const candidate of prompts) {
        const voicing = triadVoicing(candidate) as readonly FretPosition[];
        const where = `${candidate.stringIndex} ${candidate.fret} ${candidate.quality} ${candidate.inversion}`;
        expect(checkAnswer(candidate, voicing, 12).correct, where).toBe(true);
        expect(checkAnswer(candidate, [...voicing].reverse(), 24).correct, where).toBe(true);
      }
    });

    it('accepts exactly the shapes of its inversion on its string set, never those of another inversion or string set', () => {
      const tally = { accepted12: 0, accepted24: 0, moreThanOne12: 0, moreThanOne24: 0 };
      for (const candidate of playable()) {
        const set = promptStringSet(candidate) as number;
        const rootPitchClass = noteAt(candidate.stringIndex, candidate.fret).pitchClass;
        for (const fretCount of [12, 24] as const) {
          let own = 0;
          for (const lowestString of TRIAD_STRING_SETS) {
            for (const shape of triadShapes(rootPitchClass, candidate.quality, lowestString, fretCount)) {
              const expected = lowestString === set && shape.inversion === candidate.inversion;
              const where = `${candidate.stringIndex} ${candidate.fret} ${candidate.quality} ${candidate.inversion}, shape ${shape.inversion} ${shape.positions.map((p) => p.fret).join('/')} on set ${lowestString}, ${fretCount} frets`;
              expect(checkAnswer(candidate, shape.positions, fretCount).correct, where).toBe(expected);
              if (expected) own++;
            }
          }
          if (fretCount === 12) {
            tally.accepted12 += own;
            if (own > 1) tally.moreThanOne12++;
          } else {
            tally.accepted24 += own;
            if (own > 1) tally.moreThanOne24++;
          }
        }
      }
      // 621 prompts have one valid shape on 12 frets and two have two (the all-open shape and its fret-12 copy);
      // on 24 frets 621 have two and two have three.
      expect(tally).toEqual({ accepted12: 625, accepted24: 1248, moreThanOne12: 2, moreThanOne24: 623 });
    });
  });
});

describe('chordTriadShapes', () => {
  it('spells the tones from the given chord, not with the Práctica root spelling', () => {
    const aSharp = buildChord('A#', 'maj'); // the harmonic V of D# minor
    const shapes = chordTriadShapes(aSharp, 3, 12);
    expect(shapes.length).toBeGreaterThan(0);
    expect(shapes[0]?.tones.map((t) => t.note)).toEqual(['A#', 'C##', 'E#']);
  });
  it('finds the same positions as triadShapes for the same pitch classes', () => {
    const positions = (s: readonly TriadShape[]) => s.map((x) => [x.inversion, x.positions.map((p) => p.fret)]);
    expect(positions(chordTriadShapes(buildChord('C', 'maj'), 3, 24))).toEqual(positions(triadShapes(0, 'maj', 3, 24)));
  });
  it('lists C major first inversion on strings 3-2-1 as frets 9, 8, 8 only within 12 frets', () => {
    const first = chordTriadShapes(buildChord('C', 'maj'), 3, 12).filter((s) => s.inversion === 'first');
    expect(first.map((s) => s.positions.map((p) => p.fret))).toEqual([[9, 8, 8]]);
  });
  it('orders shapes by the lowest fret first', () => {
    const [a, b] = chordTriadShapes(buildChord('G', 'maj'), 3, 12).filter((s) => s.inversion !== 'first'); // [12,12,10] root, [7,8,7] second
    expect(compareTriadShapes(b!, a!)).toBeLessThan(0);
  });
  it('gives nothing for a string set outside TRIAD_STRING_SETS', () => {
    expect(chordTriadShapes(buildChord('C', 'maj'), 4, 12)).toEqual([]);
  });
});
