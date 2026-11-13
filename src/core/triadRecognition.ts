import { FretPosition } from './fretboard';
import { PracticeInversion, PracticePrompt, PracticeQuality } from './practice';
import { chordFrequencies } from './voiceLeading';

export interface RecognitionGuess {
  readonly quality: PracticeQuality;
  readonly inversion: PracticeInversion;
}

export interface GuessCheck {
  readonly qualityCorrect: boolean;
  readonly inversionCorrect: boolean;
  readonly correct: boolean;
}

export function checkGuess(prompt: PracticePrompt, guess: RecognitionGuess): GuessCheck {
  const qualityCorrect = guess.quality === prompt.quality;
  const inversionCorrect = guess.inversion === prompt.inversion;
  return { qualityCorrect, inversionCorrect, correct: qualityCorrect && inversionCorrect };
}

export interface RecognitionScore {
  readonly correct: number;
  readonly attempts: number;
}

export const EMPTY_SCORE: RecognitionScore = { correct: 0, attempts: 0 };

export function addResult(score: RecognitionScore, check: GuessCheck): RecognitionScore {
  return { correct: score.correct + (check.correct ? 1 : 0), attempts: score.attempts + 1 };
}

/** The sounds of a voicing: first the block chord, then each note alone from the lowest string to the highest. */
export function recognitionSounds(voicing: readonly FretPosition[]): number[][] {
  const frequencies = chordFrequencies([...voicing].sort((a, b) => a.string - b.string));
  return [frequencies, ...frequencies.map((frequency) => [frequency])];
}
