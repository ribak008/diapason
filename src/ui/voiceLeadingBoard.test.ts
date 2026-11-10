import { describe, expect, it } from 'vitest';
import { buildVoiceLeadingPrompt } from '../core/progressions';
import { type ChordMarks, judgeProgression } from '../core/voiceLeading';
import { changeView, markingView, positionLabel } from './voiceLeadingBoard';

const prompt = buildVoiceLeadingPrompt(0, 'major', 'major-classical', 3, 'first');
const CORRECT_MARKS: readonly ChordMarks[] = [
  [9, 8, 8],
  [10, 10, 8],
  [7, 8, 7],
  [9, 8, 8],
];
const NONE: ChordMarks = [null, null, null];

describe('markingView', () => {
  it('shows the active chord unlabelled and the previous one as ghosts before the check', () => {
    const v = markingView(prompt, [[9, 8, 8], [10, 10, null], NONE, NONE], 1, null);
    expect(v.highlights.map((h) => [h.string, h.fret, h.label])).toEqual([
      [3, 10, ''],
      [4, 10, ''],
    ]);
    expect(v.ghosts).toEqual([
      { string: 3, fret: 9 },
      { string: 4, fret: 8 },
      { string: 5, fret: 8 },
    ]);
    expect(v.shapes).toEqual([]);
  });
  it('has no ghosts on the first step and shows partial previous marks as ghosts', () => {
    expect(markingView(prompt, [[9, 8, 8], NONE, NONE, NONE], 0, null).ghosts).toEqual([]);
    const v = markingView(prompt, [[9, 8, 8], [10, null, null], NONE, NONE], 2, null);
    expect(v.ghosts).toEqual([{ string: 3, fret: 10 }]);
    expect(v.highlights).toEqual([]);
  });
  it('labels marks after the check by the label mode, root distinguished', () => {
    const v = markingView(prompt, CORRECT_MARKS, 0, { mode: 'degrees' });
    expect(v.highlights.map((h) => [h.label, h.role])).toEqual([
      ['3', 'other'],
      ['5', 'other'],
      ['1', 'root'],
    ]);
  });
});

describe('changeView', () => {
  it('rings the common notes of a selected change', () => {
    const r = judgeProgression(prompt, CORRECT_MARKS, 12);
    const v = changeView(prompt, CORRECT_MARKS, r.changes[0]!, 'names', true);
    expect(v.highlights.filter((h) => h.marked).map((h) => [h.string, h.fret])).toEqual([[5, 8]]);
    expect(v.ghosts).toEqual([
      { string: 3, fret: 9 },
      { string: 4, fret: 8 },
      { string: 5, fret: 8 },
    ]);
    expect(v.shapes).toEqual([]);
  });
  it('draws the ghosts and rings from the reference when the chord before is not valid', () => {
    // [9, 8, 9] is no C shape in first inversion, so the change starts from the recommended C: [9, 8, 8].
    const marks = [[9, 8, 9], [10, 10, 8], NONE, NONE] as const;
    const change = judgeProgression(prompt, marks, 12).changes[0]!;
    const v = changeView(prompt, marks, change, 'names', false);
    expect(v.ghosts).toEqual([
      { string: 3, fret: 9 },
      { string: 4, fret: 8 },
      { string: 5, fret: 8 },
    ]);
    expect(v.highlights.filter((h) => h.marked).map((h) => [h.string, h.fret])).toEqual([[5, 8]]);
  });
  it('rings a recommended-only dot that sits on a ghost position', () => {
    // The owner's F misses the shared note on string 1; the recommended F brings it back on the ghost.
    const marks = [[9, 8, 8], [10, 10, 3], NONE, NONE] as const;
    const change = judgeProgression(prompt, marks, 12).changes[0]!;
    const v = changeView(prompt, marks, change, 'names', true);
    const recommended = v.highlights.filter((h) => h.variant === 'recommended');
    expect(recommended.map((h) => [h.string, h.fret, h.marked])).toEqual([[5, 8, true]]);
  });
  it('adds the recommended voicing of a wrong change in its own variant, once per position', () => {
    const marks = [[9, 8, 8], [10, 10, 8], [4, 3, 3], [5, 5, 3]] as const;
    const v = changeView(prompt, marks, judgeProgression(prompt, marks, 12).changes[1]!, 'names', true);
    expect(v.highlights.filter((h) => h.variant === 'recommended').map((h) => h.fret)).toEqual([7, 8, 7]);
    expect(new Set(v.highlights.map((h) => `${h.string}:${h.fret}`)).size).toBe(v.highlights.length);
    expect(v.shapes[0]?.label).toBe('La más cercana');
  });
  it('does not repeat a recommended position the owner already marked', () => {
    const marks = [[9, 8, 8], [10, 10, 8], [7, 8, 8], [9, 8, 8]] as const;
    const v = changeView(prompt, marks, judgeProgression(prompt, marks, 12).changes[1]!, 'names', true);
    expect(new Set(v.highlights.map((h) => `${h.string}:${h.fret}`)).size).toBe(v.highlights.length);
    // [7, 8, 8] shares strings 3 and 4 with the recommended [7, 8, 7]; only the last string adds a dot.
    expect(v.highlights.filter((h) => h.variant === 'recommended').map((h) => [h.string, h.fret])).toEqual([[5, 7]]);
    expect(v.highlights).toHaveLength(4);
  });
});

describe('positionLabel', () => {
  const g = prompt.chords[2]!;
  it('labels a wrong note by its name only in names mode', () => {
    expect(positionLabel(g, 5, 8, 'names')).toEqual({ label: 'C', role: 'other' });
    expect(positionLabel(g, 5, 8, 'degrees')).toEqual({ label: '', role: 'other' });
  });
  it('labels chord tones and distinguishes the root', () => {
    expect(positionLabel(g, 4, 8, 'degrees')).toEqual({ label: '1', role: 'root' });
    expect(positionLabel(g, 3, 7, 'names')).toEqual({ label: 'D', role: 'other' });
  });
});
