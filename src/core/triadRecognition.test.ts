import { describe, expect, it } from 'vitest';
import { buildPrompt } from './practice';
import {
  EMPTY_SCORE,
  GuessCheck,
  addResult,
  augmentedTwins,
  checkGuess,
  recognitionSounds,
} from './triadRecognition';
import { chordFrequencies } from './voiceLeading';

describe('checkGuess', () => {
  const prompt = buildPrompt(1, 5, 'min', 'first');

  it('accepts the right quality and inversion', () => {
    expect(checkGuess(prompt, { quality: 'min', inversion: 'first' })).toEqual({
      qualityCorrect: true,
      inversionCorrect: true,
      correct: true,
    });
  });

  it('flags a wrong quality', () => {
    expect(checkGuess(prompt, { quality: 'maj', inversion: 'first' })).toEqual({
      qualityCorrect: false,
      inversionCorrect: true,
      correct: false,
    });
  });

  it('flags a wrong inversion', () => {
    expect(checkGuess(prompt, { quality: 'min', inversion: 'second' })).toEqual({
      qualityCorrect: true,
      inversionCorrect: false,
      correct: false,
    });
  });
});

describe('checkGuess on augmented triads', () => {
  const prompt = buildPrompt(1, 8, 'aug', 'first');

  it('accepts every inversion, because an augmented shape is all three at once', () => {
    for (const inversion of ['root', 'first', 'second'] as const) {
      expect(checkGuess(prompt, { quality: 'aug', inversion })).toEqual({
        qualityCorrect: true,
        inversionCorrect: true,
        correct: true,
      });
    }
  });

  it('still flags a wrong quality', () => {
    expect(checkGuess(prompt, { quality: 'maj', inversion: 'first' }).correct).toBe(false);
  });

  it('still judges the inversion when the prompt is not augmented', () => {
    const major = buildPrompt(1, 8, 'maj', 'first');
    expect(checkGuess(major, { quality: 'aug', inversion: 'root' }).inversionCorrect).toBe(false);
  });
});

describe('augmentedTwins', () => {
  it('names the two other augmented triads with the same notes', () => {
    expect(augmentedTwins('C')).toEqual(['E', 'Ab']);
  });

  it('prefers the spelling with fewer accidentals', () => {
    expect(augmentedTwins('F')).toEqual(['A', 'Db']);
  });
});

describe('addResult', () => {
  const right: GuessCheck = { qualityCorrect: true, inversionCorrect: true, correct: true };
  const wrong: GuessCheck = { qualityCorrect: false, inversionCorrect: true, correct: false };

  it('counts a correct attempt', () => {
    expect(addResult(EMPTY_SCORE, right)).toEqual({ correct: 1, attempts: 1 });
  });

  it('counts a wrong attempt without adding to correct', () => {
    expect(addResult({ correct: 1, attempts: 1 }, wrong)).toEqual({ correct: 1, attempts: 2 });
  });

  it('does not mutate the input score', () => {
    const score = { correct: 1, attempts: 1 };
    addResult(score, right);
    expect(score).toEqual({ correct: 1, attempts: 1 });
    expect(EMPTY_SCORE).toEqual({ correct: 0, attempts: 0 });
  });
});

describe('recognitionSounds', () => {
  const voicing = [
    { string: 2, fret: 2 },
    { string: 0, fret: 3 },
    { string: 1, fret: 2 },
  ];

  it('returns the block chord followed by each note from the lowest string up', () => {
    const sorted = [...voicing].sort((a, b) => a.string - b.string);
    const frequencies = chordFrequencies(sorted);
    const sounds = recognitionSounds(voicing);
    expect(sounds).toHaveLength(4);
    expect(sounds[0]).toHaveLength(3);
    expect(sounds[0]).toEqual(frequencies);
    expect(sounds.slice(1).every((sound) => sound.length === 1)).toBe(true);
    expect(sounds.slice(1).map((sound) => sound[0])).toEqual(frequencies);
  });

  it('does not reorder the input', () => {
    recognitionSounds(voicing);
    expect(voicing.map((position) => position.string)).toEqual([2, 0, 1]);
  });
});
