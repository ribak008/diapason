import { describe, expect, it } from 'vitest';
import { centsText, readingText, stringNote, tunedCountText, verdictDetail, verdictTitle } from './tunerText';

describe('tuner text', () => {
  it('writes signed whole cents, with a singular', () => {
    expect([-18.2, -1, 0, -0.3, 1, 12.6].map(centsText)).toEqual([
      '-18 cents', '-1 cent', '0 cents', '0 cents', '+1 cent', '+13 cents',
    ]);
  });

  it('says what to do and why', () => {
    expect([verdictTitle('flat'), verdictDetail('flat', -18)]).toEqual(['Aprieta la clavija', 'Está grave: -18 cents']);
    expect([verdictTitle('sharp'), verdictDetail('sharp', 12)]).toEqual(['Afloja la clavija', 'Está aguda: +12 cents']);
    expect([verdictTitle('tuned'), verdictDetail('tuned', 1)]).toEqual(['Afinada', '+1 cent']);
  });

  it('numbers the strings as a guitarist does', () => {
    expect(readingText(1, -18)).toBe('Cuerda 5 · 108.9 Hz · objetivo 110.0 Hz');
    expect([0, 1, 2, 3, 4, 5].map(stringNote).join(' ')).toBe('E A D G B E');
  });

  it('counts the strings in tune', () => {
    expect(tunedCountText([true, false, true, false, false, false])).toBe('2 de 6 cuerdas afinadas');
  });
});
