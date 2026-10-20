import { describe, expect, it } from 'vitest';
import { CHORD_TEMPLATES } from './chords';
import { DegreeInfo, HarmonyChord, buildChord, explanationFor, getDegrees } from './harmony';
import { CIRCLE_POSITIONS, KeyMode, getKey } from './keys';
import { parseNote, pitchClassOf } from './notes';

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

const LETTERS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
const LETTER_PITCH_CLASSES = [0, 2, 4, 5, 7, 9, 11];
const DEGREE_SEMITONES: Readonly<Record<string, number>> = {
  '1': 0, b2: 1, '2': 2, b3: 3, '3': 4, '4': 5, '#4': 6, b5: 6, '5': 7, '#5': 8,
  b6: 8, '6': 9, bb7: 9, b7: 10, '7': 11, '9': 2, '#11': 6,
};

/** Pitch class of a written note; supports double accidentals, unlike parseNote. */
const pitchOfNote = (note: string): number => {
  const base = LETTER_PITCH_CLASSES[LETTERS.indexOf(note[0] as string)] as number;
  const accidentals = note.slice(1);
  const shift = accidentals.split('#').length - accidentals.split('b').length;
  return pitchClassOf(base + shift);
};

const degreeLetterCount = (degree: string): number => Number(degree.replace(/\D/g, ''));

function expectFaithfulTones(chord: HarmonyChord): void {
  const rootLetter = LETTERS.indexOf(chord.root[0] as string);
  for (const tone of chord.tones) {
    expect(tone.note[0]).toBe(LETTERS[(rootLetter + degreeLetterCount(tone.degree) - 1) % 7]);
    expect(pitchOfNote(tone.note)).toBe(tone.pitchClass);
    expect(pitchClassOf(tone.pitchClass - chord.rootPitchClass)).toBe(
      DEGREE_SEMITONES[tone.degree],
    );
  }
}

type DoubleAccidentalCase = readonly [
  number,
  KeyMode,
  string,
  string,
  readonly string[],
  readonly string[] | null,
  readonly string[] | null,
];

const DOUBLE_ACCIDENTAL_CASES: readonly DoubleAccidentalCase[] = [
  [4, 'major', 'Vaug', 'Baug', ['B', 'D#', 'F##'], ['1', '3', '#5'], ['J1', 'M3', 'aug5']],
  [5, 'major', 'Vaug', 'F#aug', ['F#', 'A#', 'C##'], null, null],
  [5, 'major', 'III7', 'D#7', ['D#', 'F##', 'A#', 'C#'], null, null],
  [6, 'major', 'Vaug', 'C#aug', ['C#', 'E#', 'G##'], null, null],
  [6, 'major', 'III7', 'A#7', ['A#', 'C##', 'E#', 'G#'], null, null],
  [6, 'major', 'VI7', 'D#7', ['D#', 'F##', 'A#', 'C#'], null, null],
  [5, 'minor', 'V7', 'D#7', ['D#', 'F##', 'A#', 'C#'], null, null],
  [6, 'minor', 'V7', 'A#7', ['A#', 'C##', 'E#', 'G#'], null, null],
  [7, 'major', 'iv', 'Gbm', ['Gb', 'Bbb', 'Db'], null, null],
  [7, 'major', 'vii°7', 'Cdim7', ['C', 'Eb', 'Gb', 'Bbb'], null, null],
  // The augmented and diminished ideas of the "more ideas" spec: single sharps, then fallbacks to a plain root.
  [5, 'major', 'Iaug', 'Baug', ['B', 'D#', 'F##'], ['1', '3', '#5'], ['J1', 'M3', 'aug5']],
  [6, 'major', 'Iaug', 'F#aug', ['F#', 'A#', 'C##'], null, null],
  [2, 'major', '#II°7', 'E#dim7', ['E#', 'G#', 'B', 'D'], ['1', 'b3', 'b5', 'bb7'], ['J1', 'm3', 'dis5', 'dis7']],
  [3, 'major', '#II°7', 'B#dim7', ['B#', 'D#', 'F#', 'A'], null, null],
  [4, 'major', '#II°7', 'Gdim7', ['G', 'Bb', 'Db', 'Fb'], null, null],
  [6, 'major', '#II°7', 'Adim7', ['A', 'C', 'Eb', 'Gb'], null, null],
  [8, 'major', '#IV°7', 'Ddim7', ['D', 'F', 'Ab', 'Cb'], null, null],
  [5, 'major', '#V°7', 'Gdim7', ['G', 'Bb', 'Db', 'Fb'], null, null],
  [6, 'major', '#V°7', 'Ddim7', ['D', 'F', 'Ab', 'Cb'], null, null],
  [5, 'minor', 'IIIaug', 'Baug', ['B', 'D#', 'F##'], null, null],
  [6, 'minor', 'IIIaug', 'F#aug', ['F#', 'A#', 'C##'], null, null],
  [4, 'minor', '#i°7', 'Ddim7', ['D', 'F', 'Ab', 'Cb'], null, null],
  [5, 'minor', '#i°7', 'Adim7', ['A', 'C', 'Eb', 'Gb'], null, null],
  [6, 'minor', '#i°7', 'Edim7', ['E', 'G', 'Bb', 'Db'], null, null],
  [6, 'minor', '#III°7', 'Gdim7', ['G', 'Bb', 'Db', 'Fb'], null, null],
  [4, 'minor', '#iv°7', 'Gdim7', ['G', 'Bb', 'Db', 'Fb'], null, null],
  [5, 'minor', '#iv°7', 'Ddim7', ['D', 'F', 'Ab', 'Cb'], null, null],
  [6, 'minor', '#iv°7', 'Adim7', ['A', 'C', 'Eb', 'Gb'], null, null],
];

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
        for (const chord of [d.triad, d.seventh]) expectFaithfulTones(chord);
      });
    }
  });

  it.each([-1, 12, 1.5])('throws on position %s', (position) => {
    expect(() => getDegrees(position, 'major')).toThrow();
  });
});

const C_MAJOR_IDEAS: ReadonlyArray<readonly [string, string, readonly string[]]> = [
  ['Imaj7', 'Cmaj7', ['C', 'E', 'G', 'B']],
  ['I6', 'C6', ['C', 'E', 'G', 'A']],
  ['I7', 'C7', ['C', 'E', 'G', 'Bb']],
  ['#I°7', 'C#dim7', ['C#', 'E', 'G', 'Bb']],
  ['Iaug', 'Caug', ['C', 'E', 'G#']],
  ['ii7', 'Dm7', ['D', 'F', 'A', 'C']],
  ['II7', 'D7', ['D', 'F#', 'A', 'C']],
  ['#II°7', 'D#dim7', ['D#', 'F#', 'A', 'C']],
  ['iii7', 'Em7', ['E', 'G', 'B', 'D']],
  ['III7', 'E7', ['E', 'G#', 'B', 'D']],
  ['IVmaj7', 'Fmaj7', ['F', 'A', 'C', 'E']],
  ['IVmaj7#11', 'Fmaj7#11', ['F', 'A', 'C', 'E', 'B']],
  ['iv', 'Fm', ['F', 'Ab', 'C']],
  ['#IV°7', 'F#dim7', ['F#', 'A', 'C', 'Eb']],
  ['V7', 'G7', ['G', 'B', 'D', 'F']],
  ['Vsus4', 'Gsus4', ['G', 'C', 'D']],
  ['Vaug', 'Gaug', ['G', 'B', 'D#']],
  ['V9', 'G9', ['G', 'B', 'D', 'F', 'A']],
  ['#V°7', 'G#dim7', ['G#', 'B', 'D', 'F']],
  ['vi7', 'Am7', ['A', 'C', 'E', 'G']],
  ['VI7', 'A7', ['A', 'C#', 'E', 'G']],
  ['viim7b5', 'Bm7b5', ['B', 'D', 'F', 'A']],
  ['vii°7', 'Bdim7', ['B', 'D', 'F', 'Ab']],
];

const A_MINOR_IDEAS: ReadonlyArray<readonly [string, string, readonly string[]]> = [
  ['im7', 'Am7', ['A', 'C', 'E', 'G']],
  ['im6', 'Am6', ['A', 'C', 'E', 'F#']],
  ['#i°7', 'A#dim7', ['A#', 'C#', 'E', 'G']],
  ['iim7b5', 'Bm7b5', ['B', 'D', 'F', 'A']],
  ['IIImaj7', 'Cmaj7', ['C', 'E', 'G', 'B']],
  ['III7', 'C7', ['C', 'E', 'G', 'Bb']],
  ['IIIaug', 'Caug', ['C', 'E', 'G#']],
  ['#III°7', 'C#dim7', ['C#', 'E', 'G', 'Bb']],
  ['ivm7', 'Dm7', ['D', 'F', 'A', 'C']],
  ['IV7', 'D7', ['D', 'F#', 'A', 'C']],
  ['#iv°7', 'D#dim7', ['D#', 'F#', 'A', 'C']],
  ['V7', 'E7', ['E', 'G#', 'B', 'D']],
  ['vm7', 'Em7', ['E', 'G', 'B', 'D']],
  ['VImaj7', 'Fmaj7', ['F', 'A', 'C', 'E']],
  ['#VI°7', 'F#dim7', ['F#', 'A', 'C', 'Eb']],
  ['VII7', 'G7', ['G', 'B', 'D', 'F']],
  ['#vii°7', 'G#dim7', ['G#', 'B', 'D', 'F']],
];

/** The nine ideas added by the "more ideas" spec: mode, id, degree, label, where the chord tends to go. */
const AUG_DIM_IDEAS: ReadonlyArray<readonly [KeyMode, string, number, string, string]> = [
  ['major', 'major-1-aug', 1, 'Iaug', 'IV'],
  ['major', 'major-2-passing-dim7', 2, '#II°7', 'iii'],
  ['major', 'major-4-passing-dim7', 4, '#IV°7', 'V'],
  ['major', 'major-5-passing-dim7', 5, '#V°7', 'vi'],
  ['minor', 'minor-1-passing-dim7', 1, '#i°7', 'ii°'],
  ['minor', 'minor-3-aug', 3, 'IIIaug', 'i'],
  ['minor', 'minor-3-passing-dim7', 3, '#III°7', 'iv'],
  ['minor', 'minor-4-passing-dim7', 4, '#iv°7', 'v'],
  ['minor', 'minor-6-passing-dim7', 6, '#VI°7', 'VII'],
];

const ideaRows = (position: number, mode: KeyMode) =>
  getDegrees(position, mode)
    .flatMap((d) => d.ideas)
    .map((idea) => [idea.label, idea.name, idea.tones.map((t) => t.note)]);

describe('ideas', () => {
  it('produces the expected chords for C major', () => {
    expect(ideaRows(0, 'major')).toEqual(C_MAJOR_IDEAS);
  });

  it('produces the expected chords for A minor', () => {
    expect(ideaRows(0, 'minor')).toEqual(A_MINOR_IDEAS);
  });

  it('has the planned number of ideas per degree, in every key', () => {
    for (const position of CIRCLE_POSITIONS) {
      expect(getDegrees(position, 'major').map((d) => d.ideas.length), `major ${position}`).toEqual([5, 3, 2, 4, 5, 2, 2]);
      expect(getDegrees(position, 'minor').map((d) => d.ideas.length), `minor ${position}`).toEqual([3, 1, 4, 3, 2, 2, 2]);
    }
  });

  it('gives every idea a reason, and a unique id', () => {
    const ids = new Set<string>();
    for (const mode of MODES) {
      for (const d of getDegrees(0, mode)) {
        for (const idea of d.ideas) {
          expect(idea.why.length).toBeGreaterThan(20);
          expect(ids.has(idea.id)).toBe(false);
          ids.add(idea.id);
        }
      }
    }
  });

  it('keeps the planned "tends to" for the dominant ideas', () => {
    const v = getDegrees(0, 'major')[4]?.ideas;
    expect(v?.map((i) => i.tendsTo)).toEqual(['I', 'V', 'I', 'I', 'vi']);
    expect(getDegrees(0, 'major')[0]?.ideas.map((i) => i.tendsTo)).toEqual([null, null, 'IV', 'ii', 'IV']);
  });

  it('adds the nine augmented and diminished ideas under their degree, each leading to a numeral of its key', () => {
    for (const position of CIRCLE_POSITIONS) {
      for (const [mode, id, degree, label, tendsTo] of AUG_DIM_IDEAS) {
        const degrees = getDegrees(position, mode);
        const where = `${getKey(position, mode).name} ${id}`;
        const idea = (degrees[degree - 1] as DegreeInfo).ideas.find((i) => i.id === id);
        expect(idea?.label, where).toBe(label);
        expect(idea?.tendsTo, where).toBe(tendsTo);
        const target = degrees.findIndex((d) => d.numeral === tendsTo);
        expect(target, `${where}: "${tendsTo}" is not a numeral of the key`).toBeGreaterThanOrEqual(0);
        if (label.includes('°7')) expect(target, where).toBe(degree);
      }
    }
  });

  it('writes a passing diminished chord a semitone below the chord it leads to, every note moving by step', () => {
    for (const position of CIRCLE_POSITIONS) {
      for (const [mode, id, degree, label] of AUG_DIM_IDEAS) {
        if (!label.includes('°7')) continue;
        const degrees = getDegrees(position, mode);
        const where = `${getKey(position, mode).name} ${id}`;
        const idea = (degrees[degree - 1] as DegreeInfo).ideas.find((i) => i.id === id) as HarmonyChord;
        const next = degrees[degree] as DegreeInfo;
        expect(pitchClassOf(idea.rootPitchClass + 1), where).toBe(next.triad.rootPitchClass);
        const targetPitchClasses = next.triad.tones.map((t) => t.pitchClass);
        for (const tone of idea.tones) {
          const nearest = Math.min(
            ...targetPitchClasses.map((pc) => {
              const distance = pitchClassOf(pc - tone.pitchClass);
              return Math.min(distance, 12 - distance);
            }),
          );
          expect(nearest, `${where}: ${tone.note} is more than a whole step from ${next.triad.name}`).toBeLessThanOrEqual(2);
        }
      }
    }
  });

  it('raises the fifth of the new augmented ideas a semitone into the chord they lead to', () => {
    for (const position of CIRCLE_POSITIONS) {
      for (const [mode, id, degree, label, tendsTo] of AUG_DIM_IDEAS) {
        if (!label.includes('aug')) continue;
        const degrees = getDegrees(position, mode);
        const where = `${getKey(position, mode).name} ${id}`;
        const idea = (degrees[degree - 1] as DegreeInfo).ideas.find((i) => i.id === id) as HarmonyChord;
        const fifth = idea.tones[2];
        expect(fifth?.degree, where).toBe('#5');
        const target = degrees.find((d) => d.numeral === tendsTo) as DegreeInfo;
        expect(target.triad.tones.map((t) => t.pitchClass), where).toContain(pitchClassOf((fifth?.pitchClass ?? 0) + 1));
      }
    }
  });

  it.each(CIRCLE_POSITIONS)('position %i: every idea is spelled consistently', (position) => {
    for (const mode of MODES) {
      for (const d of getDegrees(position, mode)) {
        for (const idea of d.ideas) {
          const shift = idea.label.startsWith('#') ? 1 : 0;
          expect(idea.rootPitchClass).toBe(pitchClassOf(parseNote(d.note) + shift));
          expect(idea.tones.length).toBeGreaterThanOrEqual(3);
          expect(idea.tones[0]).toMatchObject({ note: idea.root, degree: '1', interval: 'J1' });
          expect(idea.name.startsWith(idea.root)).toBe(true);
          expect(new Set(idea.tones.map((t) => t.pitchClass)).size).toBe(idea.tones.length);
          expectFaithfulTones(idea);
        }
      }
    }
  });

  it.each(DOUBLE_ACCIDENTAL_CASES)(
    '%s %s %s spells %s on the correct letters',
    (position, mode, label, name, notes, degrees, intervals) => {
      const idea = getDegrees(position, mode)
        .flatMap((d) => d.ideas)
        .find((i) => i.label === label);
      expect(idea?.name).toBe(name);
      expect(idea?.tones.map((t) => t.note)).toEqual(notes);
      if (degrees) expect(idea?.tones.map((t) => t.degree)).toEqual(degrees);
      if (intervals) expect(idea?.tones.map((t) => t.interval)).toEqual(intervals);
    },
  );

  it('falls back to a plain root when a raised root would need a double sharp', () => {
    const fSharpMajor = getDegrees(6, 'major')[0]?.ideas.find((i) => i.label === '#I°7');
    expect(fSharpMajor?.name).toBe('Gdim7');
    const dSharpMinor = getDegrees(6, 'minor')[6]?.ideas.find((i) => i.label === '#vii°7');
    expect(dSharpMinor?.name).toBe('Ddim7');
  });

  it('leaves chord detection untouched', () => {
    expect(CHORD_TEMPLATES).toHaveLength(16);
    expect(CHORD_TEMPLATES.map((t) => t.id)).not.toContain('maj7#11');
  });
});

describe('explanationFor', () => {
  it('explains the dominant with the leading tone, in both modes', () => {
    const major = explanationFor('major');
    const minor = explanationFor('minor');
    expect(major.dominant).toContain('sensible');
    expect(minor.dominant).toContain('sensible');
    expect(minor.dominant).toContain('7.ª elevada');
    expect(major.dominant).toBe(minor.dominant);
  });

  it('explains the subdominant', () => {
    expect(explanationFor('major').subdominant).toContain('plagal');
  });

  it('states which note each neighbour changes, per mode', () => {
    const major = explanationFor('major').neighbours;
    expect(major).toContain('seis de las siete notas');
    expect(major).toContain('sube la 4.ª');
    expect(major).toContain('baja la 7.ª');
    const minor = explanationFor('minor').neighbours;
    expect(minor).toContain('seis de las siete notas');
    expect(minor).toContain('sube la 6.ª');
    expect(minor).toContain('baja la 2.ª');
  });

  it('adds the minor-key note only for minor keys', () => {
    expect(explanationFor('major').minorAddition).toBeNull();
    expect(explanationFor('minor').minorAddition).toContain('menor natural');
  });
});

const WHY_ES: ReadonlyArray<readonly [string, string]> = [
  ['minor-1-m6', 'Usa la 6.ª mayor en lugar de la 6.ª menor: una tónica menor con sabor dórico.'],
  ['minor-4-7', 'Un IV mayor con 7.ª menor, prestado del modo dórico (que tiene la 6.ª mayor).'],
  ['major-1-maj7', 'Añade la sensible sobre la tríada de tónica: un acorde de casa tranquilo, estable y con color de jazz.'],
  ['major-5-7', 'La tercera mayor y la 7.ª menor forman un tritono que quiere resolver (la 3.ª sube a la tónica, la 7.ª baja a la 3.ª de I): la atracción más fuerte hacia I.'],
  ['major-5-aug', 'Sube la 5.ª un semitono, y esta sube hacia la 3.ª de I: una dominante tensa y algo misteriosa.'],
  ['minor-5-7', 'Sube la 7.ª un semitono (menor armónica): la nueva sensible sube hacia la tónica.'],
  ['minor-7-leading-dim7', 'Séptima disminuida de la sensible: contiene la 7.ª elevada, con una fuerte atracción hacia i.'],
  ['major-1-aug', 'Sube la 5.ª de la tríada de tónica un semitono, y esta sube hacia la 3.ª de IV: una tónica inquieta que empuja hacia IV.'],
  ['major-2-passing-dim7', 'Acorde disminuido de paso entre ii y iii: sus notas avanzan por grados conjuntos hacia iii.'],
  ['major-4-passing-dim7', 'Acorde disminuido de paso entre IV y V: sus notas avanzan por grados conjuntos hacia V.'],
  ['major-5-passing-dim7', 'Acorde disminuido de paso entre V y vi: sus notas avanzan por grados conjuntos hacia vi.'],
  ['minor-1-passing-dim7', 'Acorde disminuido de paso entre i y ii°: sus notas avanzan por grados conjuntos hacia ii°.'],
  ['minor-3-aug', 'Del menor armónico: su 5.ª aumentada es la sensible, que sube a la tónica de i, y todo el acorde conduce hacia i.'],
  ['minor-3-passing-dim7', 'Acorde disminuido de paso entre III y iv: sus notas avanzan por grados conjuntos hacia iv.'],
  ['minor-4-passing-dim7', 'Acorde disminuido de paso entre iv y v: sus notas avanzan por grados conjuntos hacia v.'],
  ['minor-6-passing-dim7', 'Acorde disminuido de paso entre VI y VII: sus notas avanzan por grados conjuntos hacia VII.'],
];

describe('ideas in Spanish', () => {
  it('keep the approved reasons', () => {
    const all = [...MODES.flatMap((mode) => getDegrees(0, mode).flatMap((d) => d.ideas))];
    for (const [id, why] of WHY_ES) expect(all.find((i) => i.id === id)?.why).toBe(why);
  });

  it('contain no English reason words', () => {
    const english = /\b(the|and|with|chord|adds|raises|leading tone|borrowed|softer|secondary)\b/i;
    for (const mode of MODES) {
      for (const idea of getDegrees(0, mode).flatMap((d) => d.ideas)) {
        expect(idea.why, idea.id).not.toMatch(english);
      }
    }
  });
});

describe('buildChord: major with a flat 5th', () => {
  it('builds D(b5) as D F# Ab', () => {
    const chord = buildChord('D', 'majb5');
    expect(chord.name).toBe('D(b5)');
    expect(chord.tones.map((t) => t.note)).toEqual(['D', 'F#', 'Ab']);
    expect(chord.tones.map((t) => t.degree)).toEqual(['1', '3', 'b5']);
    expect(chord.tones.map((t) => t.interval)).toEqual(['J1', 'M3', 'dis5']);
  });

  it('spells the flat 5th of Db as Abb (double flat)', () => {
    expect(buildChord('Db', 'majb5').tones.map((t) => t.note)).toEqual(['Db', 'F', 'Abb']);
  });

  it('does not touch chord detection', () => {
    expect(CHORD_TEMPLATES.map((t) => t.id)).not.toContain('majb5');
  });
});
