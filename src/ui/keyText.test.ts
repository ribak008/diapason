import { describe, expect, it } from 'vitest';
import { getKey, type KeySignature } from '../core/keys';
import { signatureCount, signatureDetail } from './keyText';

const sig = (position: number) => getKey(position, 'major').signature;

describe('signatureCount', () => {
  it.each([
    [0, 'sin alteraciones'],
    [1, '1 sostenido'],
    [4, '4 sostenidos'],
    [7, '5 bemoles'],
    [11, '1 bemol'],
  ])('position %i -> %s', (position, expected) => {
    expect(signatureCount(sig(position))).toBe(expected);
  });
});

describe('signatureDetail', () => {
  it('adds the accidentals', () => {
    expect(signatureDetail(sig(1))).toBe('1 sostenido: F#');
    expect(signatureDetail(sig(11))).toBe('1 bemol: Bb');
    expect(signatureDetail(sig(7))).toBe('5 bemoles: Bb, Eb, Ab, Db, Gb');
  });
  it('capitalizes the empty signature', () => {
    expect(signatureDetail(sig(0))).toBe('Sin alteraciones');
  });
  it('uses the right plural for every count of sharps and flats', () => {
    expect([2, 3, 6].map((p) => signatureCount(sig(p)))).toEqual([
      '2 sostenidos',
      '3 sostenidos',
      '6 sostenidos',
    ]);
    expect([8, 9, 10].map((p) => signatureCount(sig(p)))).toEqual([
      '4 bemoles',
      '3 bemoles',
      '2 bemoles',
    ]);
  });
  it('uses the plural for a literal signature of 7 accidentals', () => {
    const sharps: KeySignature = {
      count: 7,
      type: 'sharps',
      accidentals: ['F#', 'C#', 'G#', 'D#', 'A#', 'E#', 'B#'],
    };
    const flats: KeySignature = {
      count: 7,
      type: 'flats',
      accidentals: ['Bb', 'Eb', 'Ab', 'Db', 'Gb', 'Cb', 'Fb'],
    };
    expect(signatureCount(sharps)).toBe('7 sostenidos');
    expect(signatureDetail(sharps)).toBe('7 sostenidos: F#, C#, G#, D#, A#, E#, B#');
    expect(signatureCount(flats)).toBe('7 bemoles');
    expect(signatureDetail(flats)).toBe('7 bemoles: Bb, Eb, Ab, Db, Gb, Cb, Fb');
  });
});
