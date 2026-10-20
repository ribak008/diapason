import { describe, expect, it } from 'vitest';
import { ChordTone } from './chords';
import {
  ELEVENTH_CHOICES,
  ExtendedChord,
  Extensions,
  NINTH_CHOICES,
  NO_EXTENSIONS,
  SEVENTH_CHOICES,
  THIRTEENTH_CHOICES,
  buildExtendedChord,
  distinctPitchTones,
  extensionWarnings,
} from './extensions';
import { buildChord } from './harmony';
import { NATURAL_LETTERS, NATURAL_PITCH_CLASSES, pitchClassOf } from './notes';
import { PRACTICE_QUALITIES, PracticeQuality, rootNameFor } from './practice';

const ext = (partial: Partial<Extensions>): Extensions => ({ ...NO_EXTENSIONS, ...partial });
const notesOf = (chord: ExtendedChord) => chord.tones.map((tone) => tone.note);
const degreesOf = (chord: ExtendedChord) => chord.tones.map((tone) => tone.degree);
const intervalsOf = (chord: ExtendedChord) => chord.tones.map((tone) => tone.interval);

/** Pitch class of a spelled note such as "Bbb" or "C##", computed independently of the core. */
function spelledPitchClass(note: string): number {
  const base = NATURAL_PITCH_CLASSES[NATURAL_LETTERS.indexOf(note[0] as (typeof NATURAL_LETTERS)[number])] as number;
  const shift = [...note.slice(1)].reduce((sum, mark) => sum + (mark === '#' ? 1 : -1), 0);
  return pitchClassOf(base + shift);
}

describe('buildExtendedChord: known chords', () => {
  const KNOWN: ReadonlyArray<
    readonly [string, PracticeQuality, Partial<Extensions>, string, readonly string[], readonly string[], readonly string[]]
  > = [
    ['C', 'maj', { seventh: 'major' }, 'Cmaj7', ['C', 'E', 'G', 'B'], ['1', '3', '5', '7'], ['J1', 'M3', 'J5', 'M7']],
    ['C', 'maj', { seventh: 'minor' }, 'C7', ['C', 'E', 'G', 'Bb'], ['1', '3', '5', 'b7'], ['J1', 'M3', 'J5', 'm7']],
    ['C', 'min', { seventh: 'minor' }, 'Cm7', ['C', 'Eb', 'G', 'Bb'], ['1', 'b3', '5', 'b7'], ['J1', 'm3', 'J5', 'm7']],
    ['C', 'dim', { seventh: 'minor' }, 'Cm7(b5)', ['C', 'Eb', 'Gb', 'Bb'], ['1', 'b3', 'b5', 'b7'], ['J1', 'm3', 'dis5', 'm7']],
    ['C', 'dim', { seventh: 'diminished' }, 'Cdim7', ['C', 'Eb', 'Gb', 'Bbb'], ['1', 'b3', 'b5', 'bb7'], ['J1', 'm3', 'dis5', 'dis7']],
    [
      'C', 'maj', { seventh: 'major', ninth: 'natural', eleventh: 'sharp' }, 'Cmaj7(9,#11)',
      ['C', 'E', 'G', 'B', 'D', 'F#'], ['1', '3', '5', '7', '9', '#11'], ['J1', 'M3', 'J5', 'M7', 'M9', 'aug11'],
    ],
    [
      'C', 'maj', { seventh: 'minor', ninth: 'flat', thirteenth: 'natural' }, 'C7(b9,13)',
      ['C', 'E', 'G', 'Bb', 'Db', 'A'], ['1', '3', '5', 'b7', 'b9', '13'], ['J1', 'M3', 'J5', 'm7', 'm9', 'M13'],
    ],
    ['C', 'maj', { ninth: 'natural' }, 'C(add9)', ['C', 'E', 'G', 'D'], ['1', '3', '5', '9'], ['J1', 'M3', 'J5', 'M9']],
    ['F', 'aug', { seventh: 'minor' }, 'Faug7', ['F', 'A', 'C#', 'Eb'], ['1', '3', '#5', 'b7'], ['J1', 'M3', 'aug5', 'm7']],
    [
      'C', 'maj', { seventh: 'minor', ninth: 'natural', eleventh: 'natural', thirteenth: 'natural' }, 'C7(9,11,13)',
      ['C', 'E', 'G', 'Bb', 'D', 'F', 'A'], ['1', '3', '5', 'b7', '9', '11', '13'],
      ['J1', 'M3', 'J5', 'm7', 'M9', 'J11', 'M13'],
    ],
    ['C', 'min', { ninth: 'sharp' }, 'Cm(add#9)', ['C', 'Eb', 'G', 'D#'], ['1', 'b3', '5', '#9'], ['J1', 'm3', 'J5', 'aug9']],
    ['C', 'aug', { thirteenth: 'flat' }, 'Caug(addb13)', ['C', 'E', 'G#', 'Ab'], ['1', '3', '#5', 'b13'], ['J1', 'M3', 'aug5', 'm13']],
    // Letter-faithful spelling asks for double accidentals.
    ['Db', 'maj', { ninth: 'flat' }, 'Db(addb9)', ['Db', 'F', 'Ab', 'Ebb'], ['1', '3', '5', 'b9'], ['J1', 'M3', 'J5', 'm9']],
    ['B', 'maj', { ninth: 'sharp' }, 'B(add#9)', ['B', 'D#', 'F#', 'C##'], ['1', '3', '5', '#9'], ['J1', 'M3', 'J5', 'aug9']],
    ['G#', 'dim', { seventh: 'major' }, 'G#dim(maj7)', ['G#', 'B', 'D', 'F##'], ['1', 'b3', 'b5', '7'], ['J1', 'm3', 'dis5', 'M7']],
    [
      'Bb', 'maj', { seventh: 'diminished', thirteenth: 'natural' }, 'Bb7(bb7)(13)',
      ['Bb', 'D', 'F', 'Abb', 'G'], ['1', '3', '5', 'bb7', '13'], ['J1', 'M3', 'J5', 'dis7', 'M13'],
    ],
  ];

  it.each(KNOWN)('%s %s %j is %s', (root, quality, choices, name, notes, degrees, intervals) => {
    const chord = buildExtendedChord(root, quality, ext(choices));
    expect(chord.name).toBe(name);
    expect(notesOf(chord)).toEqual(notes);
    expect(degreesOf(chord)).toEqual(degrees);
    expect(intervalsOf(chord)).toEqual(intervals);
  });

  it('is the plain triad when no extension is chosen', () => {
    for (const quality of PRACTICE_QUALITIES) {
      const triad = buildChord('C', quality);
      expect(buildExtendedChord('C', quality, NO_EXTENSIONS)).toEqual({ name: triad.name, tones: triad.tones });
    }
  });
});

describe('buildExtendedChord: tones', () => {
  const SEMITONES: ReadonlyArray<readonly [Partial<Extensions>, string, number, string]> = [
    [{ seventh: 'minor' }, 'b7', 10, 'm7'],
    [{ seventh: 'major' }, '7', 11, 'M7'],
    [{ seventh: 'diminished' }, 'bb7', 9, 'dis7'],
    [{ ninth: 'flat' }, 'b9', 1, 'm9'],
    [{ ninth: 'natural' }, '9', 2, 'M9'],
    [{ ninth: 'sharp' }, '#9', 3, 'aug9'],
    [{ eleventh: 'natural' }, '11', 5, 'J11'],
    [{ eleventh: 'sharp' }, '#11', 6, 'aug11'],
    [{ thirteenth: 'flat' }, 'b13', 8, 'm13'],
    [{ thirteenth: 'natural' }, '13', 9, 'M13'],
  ];

  it.each(SEMITONES)('puts %j at %s = %i semitones above the root, labelled %s, on every root', (choice, degree, semitones, interval) => {
    for (const root of ['C', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B']) {
      const chord = buildExtendedChord(root, 'maj', ext(choice));
      const tone = chord.tones[3] as ChordTone;
      expect(chord.tones, `${root} ${degree}`).toHaveLength(4);
      expect(tone.degree, root).toBe(degree);
      expect(tone.interval, root).toBe(interval);
      expect(tone.pitchClass, root).toBe(pitchClassOf((chord.tones[0] as ChordTone).pitchClass + semitones));
    }
  });

  it('spells every extension on the letter its degree asks for', () => {
    const letterAbove = (root: string, letters: number) =>
      NATURAL_LETTERS[(NATURAL_LETTERS.indexOf(root[0] as (typeof NATURAL_LETTERS)[number]) + letters) % 7];
    const chord = buildExtendedChord('E', 'min', ext({ seventh: 'major', ninth: 'sharp', eleventh: 'sharp', thirteenth: 'flat' }));
    expect(notesOf(chord)).toEqual(['E', 'G', 'B', 'D#', 'F##', 'A#', 'C']);
    expect(chord.tones.slice(3).map((tone) => tone.note[0])).toEqual([
      letterAbove('E', 6),
      letterAbove('E', 1),
      letterAbove('E', 3),
      letterAbove('E', 5),
    ]);
  });

  it('lists the base triad first, then the 7th, 9th, 11th and 13th, skipping what is not chosen', () => {
    const all = buildExtendedChord('C', 'maj', ext({ seventh: 'major', ninth: 'natural', eleventh: 'sharp', thirteenth: 'natural' }));
    expect(degreesOf(all)).toEqual(['1', '3', '5', '7', '9', '#11', '13']);
    expect(degreesOf(buildExtendedChord('C', 'maj', ext({ thirteenth: 'natural', ninth: 'flat' })))).toEqual([
      '1', '3', '5', 'b9', '13',
    ]);
    expect(degreesOf(buildExtendedChord('C', 'min', ext({ eleventh: 'natural', seventh: 'minor' })))).toEqual([
      '1', 'b3', '5', 'b7', '11',
    ]);
  });

  it('keeps the triad of the base type unchanged under any extension', () => {
    for (const quality of PRACTICE_QUALITIES) {
      const triad = buildChord('F#', quality).tones;
      const chord = buildExtendedChord('F#', quality, ext({ seventh: 'major', ninth: 'flat', eleventh: 'sharp', thirteenth: 'natural' }));
      expect(chord.tones.slice(0, 3)).toEqual(triad);
    }
  });
});

describe('buildExtendedChord: names', () => {
  const NAME_TABLE: Readonly<Record<PracticeQuality, readonly [string, string, string, string]>> = {
    maj: ['C', 'C7', 'Cmaj7', 'C7(bb7)'],
    min: ['Cm', 'Cm7', 'Cm(maj7)', 'Cm(bb7)'],
    dim: ['Cdim', 'Cm7(b5)', 'Cdim(maj7)', 'Cdim7'],
    aug: ['Caug', 'Caug7', 'Caug(maj7)', 'Caug(bb7)'],
    majb5: ['C(b5)', 'C7(b5)', 'Cmaj7(b5)', 'C(b5)(bb7)'],
  };

  it.each(PRACTICE_QUALITIES)('names the four seventh choices of the %s base type', (quality) => {
    expect(SEVENTH_CHOICES.map((seventh) => buildExtendedChord('C', quality, ext({ seventh })).name)).toEqual(
      NAME_TABLE[quality],
    );
  });

  it('prefixes the 9th, 11th and 13th with "add" only when there is no seventh', () => {
    const upper = ext({ ninth: 'natural', eleventh: 'sharp', thirteenth: 'natural' });
    expect(buildExtendedChord('C', 'maj', upper).name).toBe('C(add9,add#11,add13)');
    expect(buildExtendedChord('C', 'maj', { ...upper, seventh: 'minor' }).name).toBe('C7(9,#11,13)');
    expect(buildExtendedChord('C', 'maj', { ...upper, seventh: 'major' }).name).toBe('Cmaj7(9,#11,13)');
    expect(buildExtendedChord('C', 'min', ext({ ninth: 'natural' })).name).toBe('Cm(add9)');
    expect(buildExtendedChord('C', 'min', ext({ seventh: 'minor', ninth: 'natural', eleventh: 'natural' })).name).toBe(
      'Cm7(9,11)',
    );
    expect(buildExtendedChord('C', 'majb5', ext({ ninth: 'natural' })).name).toBe('C(b5)(add9)');
    expect(buildExtendedChord('C', 'dim', ext({ seventh: 'diminished', ninth: 'flat' })).name).toBe('Cdim7(b9)');
  });

  it('lists the degrees in the order 9th, 11th, 13th, whatever the order they were chosen in', () => {
    expect(buildExtendedChord('C', 'maj', ext({ thirteenth: 'flat', eleventh: 'natural', ninth: 'sharp', seventh: 'minor' })).name).toBe(
      'C7(#9,11,b13)',
    );
  });

  it('starts the name with the root as it was given', () => {
    expect(buildExtendedChord('Db', 'min', ext({ seventh: 'minor' })).name).toBe('Dbm7');
    expect(buildExtendedChord('F#', 'aug', ext({ ninth: 'natural' })).name).toBe('F#aug(add9)');
  });
});

describe('extensionWarnings', () => {
  it.each(PRACTICE_QUALITIES)('warns about the natural 11th over a major third only: %s', (quality) => {
    const warns = quality === 'maj' || quality === 'aug' || quality === 'majb5';
    expect(extensionWarnings(quality, ext({ eleventh: 'natural' }))).toEqual(
      warns ? ['natural-11-over-major-third'] : [],
    );
  });

  it('never warns about the sharp 11th, or when there is no 11th', () => {
    for (const quality of PRACTICE_QUALITIES) {
      expect(extensionWarnings(quality, ext({ eleventh: 'sharp' }))).toEqual([]);
      expect(extensionWarnings(quality, NO_EXTENSIONS)).toEqual([]);
    }
  });

  it('does not depend on the other extensions', () => {
    const rest = ext({ seventh: 'minor', ninth: 'flat', thirteenth: 'natural' });
    expect(extensionWarnings('maj', { ...rest, eleventh: 'natural' })).toEqual(['natural-11-over-major-third']);
    expect(extensionWarnings('min', { ...rest, eleventh: 'natural' })).toEqual([]);
    expect(extensionWarnings('maj', rest)).toEqual([]);
  });
});

describe('distinctPitchTones', () => {
  it('keeps the first tone of each pitch class and the original order', () => {
    const chord = buildExtendedChord('C', 'min', ext({ ninth: 'sharp' })); // Eb and D# are the same key
    expect(degreesOf(chord)).toEqual(['1', 'b3', '5', '#9']);
    expect(distinctPitchTones(chord.tones).map((tone) => tone.degree)).toEqual(['1', 'b3', '5']);
    const diminished = buildExtendedChord('C', 'maj', ext({ seventh: 'diminished', thirteenth: 'natural' })); // Bbb and A
    expect(distinctPitchTones(diminished.tones).map((tone) => tone.note)).toEqual(['C', 'E', 'G', 'Bbb']);
  });

  it('returns every tone when no pitch class repeats', () => {
    const chord = buildExtendedChord('C', 'maj', ext({ seventh: 'major', ninth: 'natural', eleventh: 'sharp', thirteenth: 'natural' }));
    expect(distinctPitchTones(chord.tones)).toEqual(chord.tones);
  });
});

describe('buildExtendedChord: sweep over 12 roots, 5 base types and every combination of extensions', () => {
  /** The only pitch classes a chord may repeat, per base type, as "earlier degree~later degree". */
  const DOCUMENTED_OVERLAPS: Readonly<Record<PracticeQuality, readonly string[]>> = {
    maj: ['bb7~13'],
    min: ['b3~#9', 'bb7~13'],
    dim: ['b3~#9', 'b5~#11', 'bb7~13'],
    aug: ['#5~b13', 'bb7~13'],
    majb5: ['b5~#11', 'bb7~13'],
  };
  const SEMITONES: Readonly<Record<string, number>> = {
    b7: 10, '7': 11, bb7: 9, b9: 1, '9': 2, '#9': 3, '11': 5, '#11': 6, b13: 8, '13': 9,
  };
  const LETTERS_UP: Readonly<Record<string, number>> = {
    b7: 6, '7': 6, bb7: 6, b9: 1, '9': 1, '#9': 1, '11': 3, '#11': 3, b13: 5, '13': 5,
  };

  it('spells, labels and orders every one of the 8640 chords, with no triple accidental', () => {
    let chords = 0;
    let withDouble = 0;
    for (const quality of PRACTICE_QUALITIES) {
      const overlaps = new Set<string>();
      for (let pitchClass = 0; pitchClass < 12; pitchClass++) {
        const root = rootNameFor(pitchClass, quality);
        const names = new Set<string>();
        for (const seventh of SEVENTH_CHOICES)
          for (const ninth of NINTH_CHOICES)
            for (const eleventh of ELEVENTH_CHOICES)
              for (const thirteenth of THIRTEENTH_CHOICES) {
                const choices = { seventh, ninth, eleventh, thirteenth };
                const chord = buildExtendedChord(root, quality, choices);
                const where = `${chord.name} (${root} ${quality})`;
                chords++;
                names.add(chord.name);

                const chosen = Object.values(choices).filter((choice) => choice !== 'none').length;
                expect(chord.tones, where).toHaveLength(3 + chosen);
                expect(chord.name.startsWith(root), where).toBe(true);
                expect(chord.tones.slice(0, 3), where).toEqual(buildChord(root, quality).tones);

                const upper = chord.tones.slice(3);
                const ranks = upper.map((tone) =>
                  ['b7', '7', 'bb7'].includes(tone.degree) ? 0 : ['b9', '9', '#9'].includes(tone.degree) ? 1 : ['11', '#11'].includes(tone.degree) ? 2 : 3,
                );
                expect(ranks, where).toEqual([...ranks].sort());

                const rootPitchClass = (chord.tones[0] as ChordTone).pitchClass;
                for (const tone of upper) {
                  expect(tone.pitchClass, `${where} ${tone.degree}`).toBe(pitchClassOf(rootPitchClass + (SEMITONES[tone.degree] as number)));
                  expect(tone.note, `${where} ${tone.degree}`).toMatch(/^[A-G](#{0,2}|b{0,2})$/);
                  expect(spelledPitchClass(tone.note), `${where} ${tone.degree}`).toBe(tone.pitchClass);
                  const letter =
                    NATURAL_LETTERS[(NATURAL_LETTERS.indexOf(root[0] as (typeof NATURAL_LETTERS)[number]) + (LETTERS_UP[tone.degree] as number)) % 7];
                  expect(tone.note[0], `${where} ${tone.degree}`).toBe(letter);
                }
                if (chord.tones.some((tone) => tone.note.length > 2)) withDouble++;

                chord.tones.forEach((tone, index) => {
                  const first = chord.tones.findIndex((other) => other.pitchClass === tone.pitchClass);
                  if (first !== index) overlaps.add(`${(chord.tones[first] as ChordTone).degree}~${tone.degree}`);
                });
              }
        expect(names.size, `${root} ${quality}: every combination has its own name`).toBe(144);
      }
      expect([...overlaps].sort(), `${quality}: repeated pitch classes`).toEqual([...DOCUMENTED_OVERLAPS[quality]].sort());
    }
    expect(chords).toBe(8640);
    expect(withDouble).toBe(2448);
  });
});
