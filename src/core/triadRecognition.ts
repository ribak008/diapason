import { FretPosition } from './fretboard';
import { parseNote, pitchClassOf } from './notes';
import { PracticeInversion, PracticePrompt, PracticeQuality, rootNameFor } from './practice';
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

/**
 * An augmented triad splits the octave into three equal major thirds, so any of its shapes is the root position
 * of one augmented triad, the first inversion of another and the second inversion of the third: once the quality
 * is right, every inversion is a right answer.
 */
export function checkGuess(prompt: PracticePrompt, guess: RecognitionGuess): GuessCheck {
  const qualityCorrect = guess.quality === prompt.quality;
  const inversionCorrect = (qualityCorrect && prompt.quality === 'aug') || guess.inversion === prompt.inversion;
  return { qualityCorrect, inversionCorrect, correct: qualityCorrect && inversionCorrect };
}

/** The roots of the two other augmented triads with the same pitch classes as the one on `root`. */
export function augmentedTwins(root: string): [string, string] {
  const pitchClass = parseNote(root);
  return [rootNameFor(pitchClassOf(pitchClass + 4), 'aug'), rootNameFor(pitchClassOf(pitchClass + 8), 'aug')];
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
