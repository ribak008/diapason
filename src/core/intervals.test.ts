import { describe, expect, it } from 'vitest';
import { degreeLabel, degreeToSemitones, intervalName } from './intervals';

describe('intervalName', () => {
  it('names all intervals within an octave', () => {
    const names = ['P1', 'm2', 'M2', 'm3', 'M3', 'P4', 'TT', 'P5', 'm6', 'M6', 'm7', 'M7', 'P8'];
    names.forEach((name, semitones) => expect(intervalName(semitones)).toBe(name));
  });
  it('folds larger distances modulo the octave', () => {
    expect(intervalName(14)).toBe('M2');
    expect(intervalName(24)).toBe('P1');
  });
  it('treats negative distances as ascending modulo the octave', () => {
    expect(intervalName(-5)).toBe('P5');
  });
});

describe('degreeLabel', () => {
  it('labels all 12 semitone offsets', () => {
    const labels = ['1', 'b2', '2', 'b3', '3', '4', 'b5', '5', 'b6', '6', 'b7', '7'];
    labels.forEach((label, semitones) => expect(degreeLabel(semitones)).toBe(label));
  });
  it('wraps modulo 12', () => {
    expect(degreeLabel(19)).toBe('5');
    expect(degreeLabel(-1)).toBe('7');
  });
});

describe('degreeToSemitones', () => {
  it('converts labels to semitones', () => {
    expect(degreeToSemitones('1')).toBe(0);
    expect(degreeToSemitones('b3')).toBe(3);
    expect(degreeToSemitones('#4')).toBe(6);
    expect(degreeToSemitones('b5')).toBe(6);
    expect(degreeToSemitones('7')).toBe(11);
    expect(degreeToSemitones('b7')).toBe(10);
  });
  it('rejects invalid labels', () => {
    expect(() => degreeToSemitones('8')).toThrow();
    expect(() => degreeToSemitones('x')).toThrow();
  });
});
