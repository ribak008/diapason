import { describe, expect, it } from 'vitest';
import { CHORD_TEMPLATES, Voicing, detectChord, voicingPitches } from './chords';
import { parseNote } from './notes';

const X = null;

// [label, voicing (low E -> high E), expected best chord name]
const KNOWN_CHORDS: ReadonlyArray<readonly [string, Voicing, string]> = [
  ['open C', [X, 3, 2, 0, 1, 0], 'C'],
  ['open Am7', [X, 0, 2, 0, 1, 0], 'Am7'],
  ['open G', [3, 2, 0, 0, 0, 3], 'G'],
  ['G/B', [X, 2, 0, 0, 0, 3], 'G/B'],
  ['Bdim', [X, 2, 3, 4, 3, X], 'Bdim'],
  ['Csus4', [X, 3, 3, 0, 1, 1], 'Csus4'],
  ['Dm', [X, X, 0, 2, 3, 1], 'Dm'],
  ['E7', [0, 2, 0, 1, 0, 0], 'E7'],
  ['Fmaj7', [X, X, 3, 2, 1, 0], 'Fmaj7'],
  ['barre F', [1, 3, 3, 2, 1, 1], 'F'],
  ['open Em', [0, 2, 2, 0, 0, 0], 'Em'],
  ['open A', [X, 0, 2, 2, 2, 0], 'A'],
  ['open Am', [X, 0, 2, 2, 1, 0], 'Am'],
  ['open D', [X, X, 0, 2, 3, 2], 'D'],
  ['open E', [0, 2, 2, 1, 0, 0], 'E'],
  ['Cmaj7', [X, 3, 2, 0, 0, 0], 'Cmaj7'],
  ['A7', [X, 0, 2, 0, 2, 0], 'A7'],
  ['D7', [X, X, 0, 2, 1, 2], 'D7'],
  ['G7', [3, 2, 0, 0, 0, 1], 'G7'],
  ['Em7', [0, 2, 0, 0, 0, 0], 'Em7'],
  ['Dm7', [X, X, 0, 2, 1, 1], 'Dm7'],
  ['Asus2', [X, 0, 2, 2, 0, 0], 'Asus2'],
  ['Dsus2', [X, X, 0, 2, 3, 0], 'Dsus2'],
  ['Asus4', [X, 0, 2, 2, 3, 0], 'Asus4'],
  ['Dsus4', [X, X, 0, 2, 3, 3], 'Dsus4'],
  ['C/E', [0, 3, 2, 0, 1, 0], 'C/E'],
  ['D/F#', [2, X, 0, 2, 3, 2], 'D/F#'],
  ['C/G', [3, 3, 2, 0, 1, 0], 'C/G'],
  ['Caug', [X, 3, 2, 1, 1, 0], 'Caug'],
  ['Cdim7', [X, 3, 4, 2, 4, X], 'Cdim7'],
  ['Am6 shape (F#m7b5 reading excluded)', [X, 0, 2, 2, 1, 2], 'Am6'],
  ['Am/C (first inversion of Am)', [X, 3, 2, 2, 1, 0], 'Am/C'],
  ['Cadd9', [X, 3, 2, 0, 3, 0], 'Cadd9'],
  ['Dm7b5 (Bm7b5-like voicing on D)', [X, X, 0, 1, 1, 1], 'Dm7b5'],
  ['C9', [X, 3, 2, 3, 3, 3], 'C9'],
  ['power chord C5', [X, 3, 5, 5, X, X], 'C5'],
  ['Bb barre', [X, 1, 3, 3, 3, 1], 'Bb'],
  ['F#m barre', [2, 4, 4, 2, 2, 2], 'F#m'],
  ['B7', [X, 2, 1, 2, 0, 2], 'B7'],
  ['Gmaj7', [3, 2, 0, 0, 0, 2], 'Gmaj7'],
];

describe('detectChord: known chord table', () => {
  it.each(KNOWN_CHORDS)('%s', (_label, voicing, expected) => {
    const result = detectChord(voicing);
    expect(result.length).toBeGreaterThan(0);
    expect(result[0]?.name).toBe(expected);
  });
});

describe('detectChord: candidate fields', () => {
  it('returns root, quality and bass pitch classes for a slash chord', () => {
    const best = detectChord([X, 2, 0, 0, 0, 3])[0];
    expect(best).toMatchObject({
      name: 'G/B',
      root: parseNote('G'),
      quality: 'maj',
      bass: parseNote('B'),
    });
  });
  it('has root equal to bass for root-position chords', () => {
    const best = detectChord([X, 3, 2, 0, 1, 0])[0];
    expect(best?.root).toBe(0);
    expect(best?.bass).toBe(0);
    expect(best?.quality).toBe('maj');
  });
  it('returns candidates sorted by score, best first', () => {
    const result = detectChord([X, 3, 2, 2, 1, 0]);
    for (let i = 1; i < result.length; i++) {
      expect((result[i - 1]?.score ?? 0) >= (result[i]?.score ?? 0)).toBe(true);
    }
  });
  it('offers alternative readings (Am/C vs C6)', () => {
    const names = detectChord([X, 3, 2, 2, 1, 0]).map((c) => c.name);
    expect(names[0]).toBe('Am/C');
    expect(names).toContain('C6');
  });
  it('ranks a complete inversion above an extended chord that omits its fifth', () => {
    const result = detectChord([X, 3, 2, 2, 1, 0]);
    expect(result.slice(0, 2).map((c) => c.name)).toEqual(['Am/C', 'C6']);
    expect(result[0]?.score).toBe(80);
    expect(result[1]?.score).toBe(75);
  });
  it('offers alternative readings (Csus4 vs Fsus2/C)', () => {
    const names = detectChord([X, 3, 3, 0, 1, 1]).map((c) => c.name);
    expect(names[0]).toBe('Csus4');
    expect(names).toContain('Fsus2/C');
  });
  it('lists dim7 symmetric readings, best is root position', () => {
    const result = detectChord([X, 3, 4, 2, 4, X]);
    expect(result[0]?.name).toBe('Cdim7');
    expect(result.map((c) => c.name)).toContain('Ebdim7/C');
  });
  it('scores a complete chord above the same chord missing its fifth', () => {
    const full = detectChord([X, 3, 2, 0, 0, 0])[0]; // Cmaj7 with fifth
    const noFifth = detectChord([X, 3, X, 4, 5, X])[0]; // C E B... no fifth
    expect(full?.name).toBe('Cmaj7');
    expect(noFifth?.name).toBe('Cmaj7');
    expect((full?.score ?? 0) > (noFifth?.score ?? 0)).toBe(true);
  });
});

describe('detectChord: muted strings and bass', () => {
  it('ignores muted strings', () => {
    expect(detectChord([X, 3, 2, 0, 1, 0])[0]?.name).toBe('C');
    expect(detectChord([X, X, 2, 0, 1, 0])[0]?.name).toBe('C/E');
  });
  it('uses the lowest sounding string as bass even when upper strings are muted', () => {
    const best = detectChord([X, X, X, 0, 1, 0])[0]; // G B E -> Em/G
    expect(best?.bass).toBe(parseNote('G'));
  });
  it('uses absolute pitch, not string index, to find the bass', () => {
    // D string fret 7 = A3 (57) sounds higher than open G string = G3 (55).
    const result = detectChord([X, X, 7, 0, 1, 0]);
    expect(result.map((c) => c.name)).toContain('Am7/G');
    expect(result.every((c) => c.bass === parseNote('G'))).toBe(true);
  });
  it('treats fret 0 as open, not muted', () => {
    const best = detectChord([0, 2, 2, 0, 0, 0])[0];
    expect(best?.name).toBe('Em');
  });
  it('doubled pitch classes do not change the result', () => {
    expect(detectChord([3, 2, 0, 0, 3, 3])[0]?.name).toBe('G');
  });
});

describe('detectChord: empty and degenerate input', () => {
  it('returns [] when every string is muted', () => {
    expect(detectChord([X, X, X, X, X, X])).toEqual([]);
  });
  it('returns [] for a single note', () => {
    expect(detectChord([X, X, X, 0, X, X])).toEqual([]);
  });
  it('returns [] for the same pitch class repeated (octave doubling)', () => {
    expect(detectChord([0, X, 2, X, X, 0])).toEqual([]); // E2, E3, E4: one pitch class
  });
  it('returns [] for a dyad that names no chord (minor second)', () => {
    expect(detectChord([X, 3, 9, X, X, X])).toEqual([]);
  });
  it('returns [] for a bare third (no fifth allowed on triads)', () => {
    expect(detectChord([X, 3, 2, X, X, X])).toEqual([]);
  });
  it('rejects voicings that do not have 6 entries', () => {
    expect(() => detectChord([0, 0, 0])).toThrow();
  });
  it('rejects out-of-range or non-integer frets', () => {
    expect(() => detectChord([25, X, X, X, X, X])).toThrow();
    expect(() => detectChord([-1, X, X, X, X, X])).toThrow();
    expect(() => detectChord([1.5, X, X, X, X, X])).toThrow();
  });
});

describe('voicingPitches', () => {
  it('converts a voicing to ascending-by-string absolute pitches, skipping muted strings', () => {
    expect(voicingPitches([X, 3, 2, 0, 1, 0])).toEqual([48, 52, 55, 60, 64]);
  });
  it('returns [] when all muted', () => {
    expect(voicingPitches([X, X, X, X, X, X])).toEqual([]);
  });
});

describe('detectChord: tones and inversion', () => {
  it('lists the tones of Am/C from the bass up with degree and interval', () => {
    const best = detectChord([X, 3, 2, 2, 1, 0])[0];
    expect(best?.name).toBe('Am/C');
    expect(best?.inversion).toBe('first');
    expect(best?.tones).toEqual([
      { note: 'C', pitchClass: 0, degree: 'b3', interval: 'm3' },
      { note: 'E', pitchClass: 4, degree: '5', interval: 'J5' },
      { note: 'A', pitchClass: 9, degree: '1', interval: 'J1' },
    ]);
  });

  it('reports root position, second and third inversion', () => {
    expect(detectChord([X, 0, 2, 2, 1, 0])[0]).toMatchObject({ name: 'Am', inversion: 'root' });
    expect(detectChord([0, 0, 2, 2, 1, 0])[0]).toMatchObject({ name: 'Am/E', inversion: 'second' });
    expect(detectChord([1, X, 0, 0, 0, 1])[0]).toMatchObject({ name: 'G7/F', inversion: 'third' });
  });

  it('spells augmented and diminished tones with aug and dis', () => {
    const aug = detectChord([X, 3, 2, 1, 1, 0])[0];
    expect(aug?.name).toBe('Caug');
    expect(aug?.tones.map((t) => t.interval)).toEqual(['J1', 'M3', 'aug5']);
    const dim7 = detectChord([X, 3, 4, 2, 4, X])[0];
    expect(dim7?.name).toBe('Cdim7');
    expect(dim7?.tones.map((t) => t.interval)).toEqual(['J1', 'dis5', 'dis7', 'm3']);
  });

  it('keeps each template degree list aligned with its semitone intervals', () => {
    const SEMITONES: Record<string, number> = {
      '1': 0, b2: 1, '2': 2, b3: 3, '3': 4, '4': 5, '#4': 6, b5: 6, '5': 7,
      '#5': 8, b6: 8, '6': 9, bb7: 9, b7: 10, '7': 11, '9': 2,
    };
    for (const template of CHORD_TEMPLATES) {
      expect(template.degrees).toHaveLength(template.intervals.length);
      template.degrees.forEach((degree, i) => {
        expect(SEMITONES[degree], `${template.id} degree ${degree}`).toBe(
          (template.intervals[i] as number) % 12,
        );
      });
    }
  });
});

describe('detectChord: tone spelling', () => {
  const notes = (voicing: Voicing) => detectChord(voicing)[0]?.tones.map((t) => t.note);

  it('spells open E major with G#, not Ab', () => {
    expect(notes([0, 2, 2, 1, 0, 0])).toEqual(['E', 'B', 'G#']);
  });
  it('spells open A major with C#', () => {
    expect(notes([X, 0, 2, 2, 2, 0])).toEqual(['A', 'E', 'C#']);
  });
  it('spells Db major with flats', () => {
    const best = detectChord([X, 4, 3, 1, 2, 1])[0];
    expect(best?.name).toBe('Db');
    expect(best?.tones.map((t) => t.note)).toEqual(['Db', 'F', 'Ab']);
  });
  it('spells the augmented fifth as a sharp', () => {
    expect(notes([X, 3, 2, 1, 1, 0])).toEqual(['C', 'E', 'G#']);
  });
  it('falls back to the default name when a double accidental would be needed', () => {
    expect(notes([X, 3, 4, 2, 4, X])).toEqual(['C', 'Gb', 'A', 'Eb']);
  });
  it('keeps Am/C spelled C E A', () => {
    expect(notes([X, 3, 2, 2, 1, 0])).toEqual(['C', 'E', 'A']);
  });
  it('reports "other" when the bass is neither a triad tone nor a seventh', () => {
    const c6 = detectChord([X, 0, 2, 0, 1, 0]).find((c) => c.name === 'C6/A');
    expect(c6?.inversion).toBe('other');
  });
});
