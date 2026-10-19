import { describe, expect, it } from 'vitest';
import { MAX_FRET, noteAt, positions } from './fretboard';
import { Tuning } from './tuning';

describe('noteAt', () => {
  it('returns open strings', () => {
    expect(noteAt(0, 0)).toEqual({ pitchClass: 4, pitch: 40 });
    expect(noteAt(1, 0)).toEqual({ pitchClass: 9, pitch: 45 });
    expect(noteAt(5, 0)).toEqual({ pitchClass: 4, pitch: 64 });
  });
  it('adds one semitone per fret', () => {
    expect(noteAt(0, 3)).toEqual({ pitchClass: 7, pitch: 43 });
    expect(noteAt(4, 1)).toEqual({ pitchClass: 0, pitch: 60 });
  });
  it('reaches fret 24', () => {
    expect(noteAt(5, 24)).toEqual({ pitchClass: 4, pitch: 88 });
  });
  it('rejects invalid string or fret', () => {
    expect(() => noteAt(6, 0)).toThrow();
    expect(() => noteAt(-1, 0)).toThrow();
    expect(() => noteAt(0, -1)).toThrow();
    expect(() => noteAt(0, 25)).toThrow();
    expect(() => noteAt(0, 1.5)).toThrow();
  });
  it('uses a custom tuning (drop D)', () => {
    const dropD: Tuning = { name: 'Drop D', strings: [38, 45, 50, 55, 59, 64] };
    expect(noteAt(0, 0, dropD)).toEqual({ pitchClass: 2, pitch: 38 });
  });
  it('exposes MAX_FRET = 24', () => {
    expect(MAX_FRET).toBe(24);
  });
});

describe('positions', () => {
  it('finds every D on 24 frets', () => {
    const d = positions(2, 24);
    const byString = (s: number) => d.filter((p) => p.string === s).map((p) => p.fret);
    expect(byString(0)).toEqual([10, 22]);
    expect(byString(1)).toEqual([5, 17]);
    expect(byString(2)).toEqual([0, 12, 24]);
    expect(byString(3)).toEqual([7, 19]);
    expect(byString(4)).toEqual([3, 15]);
    expect(byString(5)).toEqual([10, 22]);
  });
  it('limits to 12 frets', () => {
    const d = positions(2, 12);
    expect(d.every((p) => p.fret <= 12)).toBe(true);
    expect(d.filter((p) => p.string === 2).map((p) => p.fret)).toEqual([0, 12]);
  });
  it('every returned position matches the pitch class', () => {
    for (let pc = 0; pc < 12; pc++) {
      for (const p of positions(pc, 24)) {
        expect(noteAt(p.string, p.fret).pitchClass).toBe(pc);
      }
    }
  });
  it('is ordered by string then fret', () => {
    const e = positions(4, 12);
    expect(e[0]).toEqual({ string: 0, fret: 0 });
    expect(e[1]).toEqual({ string: 0, fret: 12 });
  });
  it('rejects fretCount other than 12 or 24', () => {
    expect(() => positions(0, 13 as 12)).toThrow();
  });
});
