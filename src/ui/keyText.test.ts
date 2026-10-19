import { describe, expect, it } from 'vitest';
import { getKey } from '../core/keys';
import { signatureCount, signatureDetail } from './keyText';

const sig = (position: number) => getKey(position, 'major').signature;

describe('signatureCount', () => {
  it.each([
    [0, 'no sharps or flats'],
    [1, '1 sharp'],
    [4, '4 sharps'],
    [7, '5 flats'],
    [11, '1 flat'],
  ])('position %i -> %s', (position, expected) => {
    expect(signatureCount(sig(position))).toBe(expected);
  });
});

describe('signatureDetail', () => {
  it('adds the accidentals', () => {
    expect(signatureDetail(sig(1))).toBe('1 sharp: F#');
    expect(signatureDetail(sig(11))).toBe('1 flat: Bb');
    expect(signatureDetail(sig(7))).toBe('5 flats: Bb, Eb, Ab, Db, Gb');
  });
  it('capitalizes the empty signature', () => {
    expect(signatureDetail(sig(0))).toBe('No sharps or flats');
  });
});
