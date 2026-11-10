import { describe, expect, it } from 'vitest';
import type { TriadShape } from './practice';
import { midiToFrequency } from './intervalPractice';
import { buildVoiceLeadingPrompt } from './progressions';
import {
  type ChordMarks,
  chordFrequencies,
  judgeProgression,
  marksToPositions,
  voiceMoves,
} from './voiceLeading';

const prompt = buildVoiceLeadingPrompt(0, 'major', 'major-classical', 3, 'first');
const frets = (s: TriadShape | undefined) => s?.positions.map((p) => p.fret);
const judge = (...marks: ChordMarks[]) => judgeProgression(prompt, marks, 12);

describe('judgeProgression', () => {
  it('accepts the closest path and totals the frets of each change', () => {
    const r = judge([9, 8, 8], [10, 10, 8], [7, 8, 7], [9, 8, 8]);
    expect(r.correct).toBe(true);
    expect(r.changes.map((c) => [c.ownerTotal, c.minimum, c.correct])).toEqual([[3, 3, true], [6, 6, true], [3, 3, true]]);
    expect(r.changes[0] && voiceMoves(r.changes[0].reference, r.changes[0].owner!).map((m) => m.delta)).toEqual([1, 2, 0]);
  });
  it('accepts a shape tied for the shortest movement and recommends the lower one', () => {
    const r = judge([9, 8, 8], [10, 10, 8], [12, 12, 10], [9, 8, 8]);
    expect(r.changes[1]?.correct).toBe(true);
    expect(frets(r.changes[1]?.recommended)).toEqual([7, 8, 7]);
  });
  it('marks a longer change wrong and recommends the closest shape', () => {
    const r = judge([9, 8, 8], [10, 10, 8], [4, 3, 3], [5, 5, 3]);
    expect(r.changes[1]).toMatchObject({ ownerTotal: 18, minimum: 6, correct: false });
    expect(frets(r.changes[1]?.recommended)).toEqual([7, 8, 7]);
    expect(r.correct).toBe(false);
  });
  it("judges the next change from the owner's own previous chord, so one mistake does not cascade", () => {
    const r = judge([9, 8, 8], [10, 10, 8], [4, 3, 3], [5, 5, 3]);
    expect(r.changes[2]).toMatchObject({ ownerTotal: 3, minimum: 3, correct: true });
  });
  it('treats wrong notes as an invalid chord and judges the next change from the recommended voicing', () => {
    const r = judge([9, 8, 8], [10, 10, 8], [7, 8, 8], [9, 8, 8]);
    expect(r.chords[2]).toBeUndefined();
    expect(r.changes[1]?.correct).toBe(false);
    expect(frets(r.changes[2]?.reference)).toEqual([7, 8, 7]);
    expect(r.changes[2]?.correct).toBe(true);
  });
  it('requires the forced inversion on the first chord and then starts from its lowest shape', () => {
    const r = judge([5, 5, 3], [10, 10, 8], [7, 8, 7], [9, 8, 8]); // C in root position
    expect(r.chords[0]).toBeUndefined();
    expect(frets(r.changes[0]?.reference)).toEqual([9, 8, 8]);
    expect(r.changes[0]?.correct).toBe(true);
    expect(r.correct).toBe(false);
    expect(r.recommendedChain.map(frets)).toEqual([[9, 8, 8], [10, 10, 8], [7, 8, 7], [9, 8, 8]]);
  });
  it("builds the recommended chain from the owner's valid first chord, each step the closest to the previous one", () => {
    expect(judge([9, 8, 8], [5, 6, 5], [4, 3, 3], [0, 1, 0]).recommendedChain.map(frets)).toEqual([
      [9, 8, 8],
      [10, 10, 8],
      [7, 8, 7],
      [9, 8, 8],
    ]);
  });
  it('counts octave copies above fret 12 as candidates on 24 frets', () => {
    const r = judgeProgression(prompt, [[21, 20, 20], [22, 22, 20], [19, 20, 19], [21, 20, 20]], 24);
    expect(r.chords.every((c) => c !== undefined)).toBe(true);
    expect(judgeProgression(prompt, [[21, 20, 20], [22, 22, 20], [19, 20, 19], [21, 20, 20]], 12).chords[0]).toBeUndefined();
  });
  it('treats an incomplete chord as invalid', () => {
    expect(judge([9, 8, null], [10, 10, 8], [7, 8, 7], [9, 8, 8]).chords[0]).toBeUndefined();
  });
});

describe('marks helpers', () => {
  it('maps marks to positions and positions to frequencies', () => {
    expect(marksToPositions([9, null, 8], 3)).toEqual([{ string: 3, fret: 9 }, { string: 5, fret: 8 }]);
    expect(chordFrequencies(marksToPositions([9, 8, 8], 3))).toEqual([64, 67, 72].map(midiToFrequency));
  });
});
