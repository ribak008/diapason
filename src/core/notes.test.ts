import { describe, expect, it } from 'vitest';
import { noteName, parseNote, pitchClassOf, spellOnLetter } from './notes';

describe('pitchClassOf', () => {
  it('wraps values into 0-11', () => {
    expect(pitchClassOf(0)).toBe(0);
    expect(pitchClassOf(12)).toBe(0);
    expect(pitchClassOf(64)).toBe(4);
    expect(pitchClassOf(-1)).toBe(11);
    expect(pitchClassOf(-13)).toBe(11);
  });
});

describe('noteName', () => {
  it('uses sharps by default', () => {
    expect(noteName(1)).toBe('C#');
    expect(noteName(10)).toBe('A#');
  });
  it('supports flat spelling', () => {
    expect(noteName(1, 'flat')).toBe('Db');
    expect(noteName(10, 'flat')).toBe('Bb');
  });
  it('leaves naturals unchanged in both modes', () => {
    expect(noteName(0, 'flat')).toBe('C');
    expect(noteName(7, 'sharp')).toBe('G');
  });
  it('normalizes out-of-range pitch classes', () => {
    expect(noteName(13)).toBe('C#');
  });
});

describe('parseNote', () => {
  it('parses naturals, sharps and flats', () => {
    expect(parseNote('C')).toBe(0);
    expect(parseNote('F#')).toBe(6);
    expect(parseNote('Bb')).toBe(10);
    expect(parseNote('Cb')).toBe(11);
    expect(parseNote('E#')).toBe(5);
  });
  it('throws on invalid input', () => {
    expect(() => parseNote('H')).toThrow();
    expect(() => parseNote('')).toThrow();
  });
});

describe('spellOnLetter', () => {
  it('spells a double sharp only when two accidentals are allowed', () => {
    expect(spellOnLetter('B', 4, 7, 2)).toBe('F##');
    expect(spellOnLetter('B', 4, 7)).toBeNull();
  });
  it('spells a double flat only when two accidentals are allowed', () => {
    expect(spellOnLetter('Gb', 2, 9, 2)).toBe('Bbb');
    expect(spellOnLetter('Gb', 2, 9)).toBeNull();
  });
  it('leaves single-accidental spellings unchanged with or without the fourth argument', () => {
    expect(spellOnLetter('F', 3, 10)).toBe('Bb');
    expect(spellOnLetter('F', 3, 10, 2)).toBe('Bb');
  });
});
