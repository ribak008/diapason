import { describe, expect, it } from 'vitest';
import { lcg } from '../test/voiceLeadingFixtures';
import {
  DEFAULT_VOICE_LEADING_SETTINGS,
  PROGRESSIONS,
  VoiceLeadingPrompt,
  buildVoiceLeadingPrompt,
  generateVoiceLeadingPrompt,
  isVoiceLeadingPlayable,
  progressionChords,
} from './progressions';
import { PRACTICE_INVERSIONS, TRIAD_STRING_SETS } from './practice';

function samePrompt(a: VoiceLeadingPrompt, b: VoiceLeadingPrompt): boolean {
  return (
    a.keyPosition === b.keyPosition &&
    a.mode === b.mode &&
    a.progression.id === b.progression.id &&
    a.stringSet === b.stringSet &&
    a.firstInversion === b.firstInversion
  );
}

describe('progressions', () => {
  it('has the ten progressions of the repertoire, six major and four minor', () => {
    expect(PROGRESSIONS.map((p) => p.numerals)).toEqual([
      'I–IV–V–I', 'I–V–vi–IV', 'I–vi–IV–V', 'vi–IV–I–V', 'ii–V–I', 'I–IV–I–V',
      'i–iv–V–i', 'i–VI–III–VII', 'i–VII–VI–V', 'ii°–V–i',
    ]);
    expect(PROGRESSIONS.filter((p) => p.mode === 'major')).toHaveLength(6);
    expect(PROGRESSIONS.filter((p) => p.mode === 'minor')).toHaveLength(4);
    expect(PROGRESSIONS.find((p) => p.id === 'minor-andalusian')?.style).toBe('la cadencia andaluza (V mayor)');
  });

  it('builds the chords from the key, with a major V in minor where marked', () => {
    const names = (id: string, position: number) =>
      progressionChords(PROGRESSIONS.find((p) => p.id === id)!, position).map((c) => c.name);
    expect(names('major-classical', 0)).toEqual(['C', 'F', 'G', 'C']);
    expect(names('major-jazz', 0)).toEqual(['Dm', 'G', 'C']);
    expect(names('minor-classical', 0)).toEqual(['Am', 'Dm', 'E', 'Am']);
    expect(names('minor-pop', 0)).toEqual(['Am', 'F', 'C', 'G']);
    expect(names('minor-andalusian', 0)).toEqual(['Am', 'G', 'F', 'E']);
    expect(names('minor-jazz', 0)).toEqual(['Bdim', 'E', 'Am']);
  });

  it('spells the harmonic V letter-faithfully in D# minor', () => {
    const chords = progressionChords(PROGRESSIONS.find((p) => p.id === 'minor-classical')!, 6);
    expect(chords.map((c) => c.name)).toEqual(['D#m', 'G#m', 'A#', 'D#m']);
    expect(chords[2]?.tones.map((t) => t.note)).toEqual(['A#', 'C##', 'E#']);
  });

  it('builds a prompt with the key name as the app writes it', () => {
    const prompt = buildVoiceLeadingPrompt(0, 'major', 'major-classical', 3, 'first');
    expect(prompt.keyName).toBe('C mayor');
    expect(prompt.chords.map((c) => c.name)).toEqual(['C', 'F', 'G', 'C']);
  });

  it('refuses an unknown progression or one of the other mode', () => {
    expect(() => buildVoiceLeadingPrompt(0, 'major', 'nope', 0, 'root')).toThrow();
    expect(() => buildVoiceLeadingPrompt(0, 'major', 'minor-pop', 0, 'root')).toThrow();
  });
});

describe('generateVoiceLeadingPrompt', () => {
  it('draws key, progression, string set and inversion in that order', () => {
    const values = [0, 0, 0.9, 0.4];
    let i = 0;
    const p = generateVoiceLeadingPrompt(DEFAULT_VOICE_LEADING_SETTINGS, 12, () => values[i++]!);
    expect([p.keyPosition, p.mode, p.progression.id, p.stringSet, p.firstInversion]).toEqual([0, 'major', 'major-classical', 3, 'first']);
  });

  it('maps the key draw over 24 slots, the upper half being minor', () => {
    const values = [12 / 24, 0, 0, 0];
    let i = 0;
    const p = generateVoiceLeadingPrompt(DEFAULT_VOICE_LEADING_SETTINGS, 24, () => values[i++]!);
    expect([p.keyPosition, p.mode, p.progression.id]).toEqual([0, 'minor', 'minor-classical']);
  });

  it('only uses enabled string sets and always returns a playable prompt', () => {
    const random = lcg(3);
    for (let n = 0; n < 200; n++) {
      const p = generateVoiceLeadingPrompt({ stringSets: [0, 2] }, 12, random);
      expect([0, 2]).toContain(p.stringSet);
      expect(isVoiceLeadingPlayable(p, 12)).toBe(true);
    }
  });

  it('never repeats the previous prompt, even with a constant random source', () => {
    const first = generateVoiceLeadingPrompt(DEFAULT_VOICE_LEADING_SETTINGS, 12, () => 0);
    const second = generateVoiceLeadingPrompt(DEFAULT_VOICE_LEADING_SETTINGS, 12, () => 0, first);
    expect(samePrompt(first, second)).toBe(false);
    expect(isVoiceLeadingPlayable(second, 12)).toBe(true);
  });

  it('rejects a prompt whose forced first inversion has no shape in the visible frets', () => {
    const unplayableOn12: VoiceLeadingPrompt[] = [];
    for (let k = 0; k < 24; k++) {
      const mode = k < 12 ? 'major' : 'minor';
      for (const progression of PROGRESSIONS.filter((p) => p.mode === mode)) {
        for (const stringSet of TRIAD_STRING_SETS) {
          for (const inversion of PRACTICE_INVERSIONS) {
            const prompt = buildVoiceLeadingPrompt(k % 12, mode, progression.id, stringSet, inversion);
            if (!isVoiceLeadingPlayable(prompt, 12) && isVoiceLeadingPlayable(prompt, 24)) {
              unplayableOn12.push(prompt);
            }
          }
        }
      }
    }
    expect(unplayableOn12.length).toBeGreaterThan(0);

    const random = lcg(11);
    for (let n = 0; n < 300; n++) {
      const p = generateVoiceLeadingPrompt(DEFAULT_VOICE_LEADING_SETTINGS, 12, random);
      expect(unplayableOn12.some((u) => samePrompt(u, p))).toBe(false);
    }
  });

  it('refuses empty string-set settings', () => {
    expect(() => generateVoiceLeadingPrompt({ stringSets: [] }, 12, () => 0)).toThrow();
  });
});
