import { describe, expect, it } from 'vitest';
import { degreeLabel, degreeToSemitones, intervalFromDegree, intervalName } from './intervals';
import { SCALES } from './scales';

describe('intervalName', () => {
  it('names all intervals within an octave', () => {
    const names = ['J1', 'm2', 'M2', 'm3', 'M3', 'J4', 'dis5', 'J5', 'm6', 'M6', 'm7', 'M7', 'J8'];
    names.forEach((name, semitones) => expect(intervalName(semitones)).toBe(name));
  });
  it('folds larger distances modulo the octave', () => {
    expect(intervalName(14)).toBe('M2');
    expect(intervalName(24)).toBe('J1');
  });
  it('treats negative distances as ascending modulo the octave', () => {
    expect(intervalName(-5)).toBe('J5');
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

describe('intervalFromDegree', () => {
  it.each([
    ['1', 'J1'],
    ['b2', 'm2'],
    ['2', 'M2'],
    ['b3', 'm3'],
    ['3', 'M3'],
    ['4', 'J4'],
    ['#4', 'aug4'],
    ['b5', 'dis5'],
    ['5', 'J5'],
    ['#5', 'aug5'],
    ['b6', 'm6'],
    ['6', 'M6'],
    ['bb7', 'dis7'],
    ['b7', 'm7'],
    ['7', 'M7'],
    ['9', 'M9'],
  ])('%s -> %s', (degree, expected) => {
    expect(intervalFromDegree(degree)).toBe(expected);
  });

  it('throws on an unknown degree label', () => {
    expect(() => intervalFromDegree('8')).toThrow();
  });

  it('maps every degree used by a built-in scale', () => {
    for (const scale of SCALES) {
      for (const degree of scale.degrees) {
        expect(() => intervalFromDegree(degree)).not.toThrow();
      }
    }
  });

  it('names the sharp 11th as an augmented 11th', () => {
    expect(intervalFromDegree('#11')).toBe('aug11');
  });
});
