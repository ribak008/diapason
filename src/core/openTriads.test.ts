import { describe, expect, it } from 'vitest';
import { FretPosition, noteAt } from './fretboard';
import {
  DEFAULT_SETTINGS,
  MAX_OPEN_TRIAD_SPAN,
  OPEN_TRIAD_STRING_SETS,
  PRACTICE_INVERSIONS,
  PRACTICE_QUALITIES,
  PracticeInversion,
  PracticePrompt,
  PracticeSettings,
  StringTriple,
  buildOpenPrompt,
  buildPrompt,
  checkAnswer,
  generatePrompt,
  hasPlayablePrompt,
  isPlayable,
  openTriadShapes,
  triadShapes,
  triadVoicing,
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

const OPEN_ONLY: PracticeSettings = { ...DEFAULT_SETTINGS, layouts: ['open'] };

/** Park-Miller generator that also counts its calls. */
const counted = (seed: number) => {
  let state = seed;
  const source = { calls: 0, random: () => 0 };
  source.random = () => {
    source.calls++;
    state = (state * 16807) % 2147483647;
    return state / 2147483647;
  };
  return source;
};

const everyOpenPrompt = (): PracticePrompt[] =>
  OPEN_TRIAD_STRING_SETS.flatMap((strings) =>
    PRACTICE_QUALITIES.flatMap((quality) =>
      PRACTICE_INVERSIONS.flatMap((inversion) =>
        Array.from({ length: 12 }, (_, fret) => buildOpenPrompt(strings, fret, quality, inversion)),
      ),
    ),
  );

describe('buildOpenPrompt', () => {
  it('puts the root on the string its inversion gives it', () => {
    expect(buildOpenPrompt(set('5-4-2'), 3, 'maj', 'root')).toEqual({
      stringNumber: 5,
      stringIndex: 1,
      openNote: 'A',
      fret: 3,
      note: 'C',
      quality: 'maj',
      inversion: 'root',
      layout: 'open',
      strings: [1, 2, 4],
    });
    expect(buildOpenPrompt(set('5-4-2'), 10, 'maj', 'first').stringNumber).toBe(4);
    expect(buildOpenPrompt(set('5-4-2'), 1, 'maj', 'second').stringNumber).toBe(2);
  });
});

describe('open prompts', () => {
  it('has 1125 playable prompts, whose voicing is accepted, as is its octave copy on 24 frets', () => {
    const playable = everyOpenPrompt().filter(isPlayable);
    expect(playable).toHaveLength(1125);
    for (const prompt of playable) {
      const voicing = triadVoicing(prompt) as readonly FretPosition[];
      expect(voicing.map((p) => p.string)).toEqual(prompt.strings);
      expect(checkAnswer(prompt, voicing, 12).correct).toBe(true);
      expect(checkAnswer(prompt, [...voicing].reverse(), 24).correct).toBe(true);
      const octave = voicing.map(({ string, fret }) => ({ string, fret: fret + 12 }));
      expect(checkAnswer(prompt, octave, 24).correct).toBe(true);
    }
  });

  it('rejects the closed triad, another open set and another inversion', () => {
    const prompt = buildOpenPrompt(set('5-4-2'), 3, 'maj', 'root');
    const reject = (shapes: readonly { readonly positions: readonly FretPosition[] }[]) => {
      expect(shapes.length).toBeGreaterThan(0);
      for (const { positions } of shapes) expect(checkAnswer(prompt, positions, 24).correct).toBe(false);
    };
    for (const lowest of [0, 1, 2, 3]) reject(triadShapes(0, 'maj', lowest, 24));
    for (const strings of OPEN_TRIAD_STRING_SETS) {
      if (strings !== prompt.strings) reject(openTriadShapes(0, 'maj', strings, 24));
    }
    reject(openTriadShapes(0, 'maj', set('5-4-2'), 24).filter((shape) => shape.inversion !== 'root'));
  });

  it('rejects an open shape as the answer to a closed prompt', () => {
    const prompt = buildPrompt(1, 3, 'maj', 'root');
    for (const { positions } of openTriadShapes(0, 'maj', set('5-4-2'), 24)) {
      expect(checkAnswer(prompt, positions, 24).correct).toBe(false);
    }
  });
});

describe('generatePrompt with layouts', () => {
  it('keeps the closed prompts and the random calls of the version before open triads', () => {
    const source = counted(1);
    const seen: string[] = [];
    let prompt: PracticePrompt | undefined;
    for (let i = 0; i < 12; i++) {
      prompt = generatePrompt(DEFAULT_SETTINGS, source.random, prompt);
      seen.push(`${prompt.stringIndex}:${prompt.fret} ${prompt.quality} ${prompt.inversion}`);
    }
    expect(seen).toEqual([
      '3:2 maj second', '4:11 min first', '2:8 dim second', '5:6 maj first', '2:8 majb5 second', '3:9 majb5 first',
      '1:11 aug second', '3:0 aug second', '1:3 min root', '2:10 majb5 root', '4:1 maj second', '2:6 dim second',
    ]);
    expect(source.calls).toBe(96);
  });

  it('starts with closed triads only and every open set ready', () => {
    expect(DEFAULT_SETTINGS.layouts).toEqual(['closed']);
    expect(DEFAULT_SETTINGS.openStringSets).toEqual(OPEN_TRIAD_STRING_SETS);
  });

  it('gives a new playable prompt for every single choice, except the one that has no shape', () => {
    for (const strings of OPEN_TRIAD_STRING_SETS) {
      for (const quality of PRACTICE_QUALITIES) {
        for (const inversion of PRACTICE_INVERSIONS) {
          const settings = { ...OPEN_ONLY, qualities: [quality], inversions: [inversion], openStringSets: [strings] };
          if (strings === set('5-3-2') && quality === 'majb5' && inversion === 'root') {
            expect(hasPlayablePrompt(settings)).toBe(false);
            expect(() => generatePrompt(settings, Math.random)).toThrow();
            continue;
          }
          expect(hasPlayablePrompt(settings)).toBe(true);
          for (const value of [0, 0.5, 0.999]) {
            const first = generatePrompt(settings, () => value);
            const second = generatePrompt(settings, () => value, first);
            for (const prompt of [first, second]) {
              expect(prompt).toMatchObject({ layout: 'open', strings, quality, inversion });
              expect(isPlayable(prompt)).toBe(true);
            }
            expect(second).not.toEqual(first);
          }
        }
      }
    }
  });

  it('uses the closed layout when the open one has no possible prompt', () => {
    const settings: PracticeSettings = {
      ...DEFAULT_SETTINGS,
      layouts: ['closed', 'open'],
      qualities: ['majb5'],
      inversions: ['root'],
      openStringSets: [set('5-3-2')],
    };
    expect(hasPlayablePrompt(settings)).toBe(true);
    for (const value of [0, 0.5, 0.999]) expect(generatePrompt(settings, () => value).layout).toBe('closed');
  });

  it('mixes both layouts about evenly and reaches every open set', () => {
    const { random } = counted(7);
    const sets = new Set<string>();
    let open = 0;
    for (let i = 0; i < 2000; i++) {
      const prompt = generatePrompt({ ...DEFAULT_SETTINGS, layouts: ['closed', 'open'] }, random);
      if (prompt.layout !== 'open') continue;
      open++;
      sets.add(prompt.strings.join());
    }
    expect(open).toBeGreaterThan(900);
    expect(open).toBeLessThan(1100);
    expect(sets.size).toBe(8);
  });

  it('throws without a layout, or without a string set for the only layout', () => {
    expect(() => generatePrompt({ ...DEFAULT_SETTINGS, layouts: [] }, Math.random)).toThrow();
    expect(() => generatePrompt({ ...OPEN_ONLY, openStringSets: [] }, Math.random)).toThrow();
    expect(generatePrompt({ ...DEFAULT_SETTINGS, openStringSets: [] }, Math.random).layout).toBe('closed');
    expect(generatePrompt({ ...OPEN_ONLY, stringSets: [] }, Math.random).layout).toBe('open');
  });
});
