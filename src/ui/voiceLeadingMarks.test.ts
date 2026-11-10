import { describe, expect, it } from 'vitest';
import {
  advanceAfterClick,
  clickMark,
  emptyMarks,
  isComplete,
  nextActiveStep,
} from './voiceLeadingMarks';

const EMPTY = [null, null, null] as const;
const FULL = [9, 8, 8] as const;

describe('emptyMarks', () => {
  it('creates one empty triple per chord', () => {
    expect(emptyMarks(3)).toEqual([EMPTY, EMPTY, EMPTY]);
  });
});

describe('isComplete', () => {
  it('is true only when all three strings have a fret', () => {
    expect(isComplete(FULL)).toBe(true);
    expect(isComplete([9, null, 8])).toBe(false);
    expect(isComplete(EMPTY)).toBe(false);
  });
  it('treats fret 0 (open string) as a note', () => {
    expect(isComplete([0, 0, 0])).toBe(true);
  });
});

describe('clickMark', () => {
  it('places, moves and removes the one note of a string', () => {
    let m = emptyMarks(4);
    m = clickMark(m, 0, 3, 3, 9);
    expect(m[0]).toEqual([9, null, null]);
    m = clickMark(m, 0, 3, 3, 7);
    expect(m[0]).toEqual([7, null, null]);
    m = clickMark(m, 0, 3, 3, 7);
    expect(m[0]).toEqual([null, null, null]);
  });
  it('ignores strings outside the set', () => {
    const m = emptyMarks(4);
    expect(clickMark(m, 0, 3, 2, 5)).toBe(m);
    expect(clickMark(m, 0, 3, 6, 5)).toBe(m);
  });
  it('never holds more than three notes per chord', () => {
    let m = emptyMarks(2);
    for (const [s, f] of [[3, 9], [4, 8], [5, 8], [5, 10], [4, 1]]) m = clickMark(m, 0, 3, s!, f!);
    expect(m[0]).toEqual([9, 1, 10]);
  });
  it('only touches the chord that was clicked', () => {
    const m = clickMark(emptyMarks(3), 1, 3, 4, 8);
    expect(m[0]).toEqual(EMPTY);
    expect(m[1]).toEqual([null, 8, null]);
    expect(m[2]).toEqual(EMPTY);
  });
  it('does not mutate its input', () => {
    const before = emptyMarks(2);
    clickMark(before, 0, 3, 3, 9);
    expect(before).toEqual([EMPTY, EMPTY]);
  });
  it('maps the string to a slot relative to the lowest string of the set', () => {
    const m = clickMark(emptyMarks(1), 0, 0, 2, 5);
    expect(m[0]).toEqual([null, null, 5]);
  });
});

describe('nextActiveStep', () => {
  it('finds the next incomplete step after the active one, wrapping around', () => {
    expect(nextActiveStep([FULL, EMPTY, FULL, EMPTY], 0)).toBe(1);
    expect(nextActiveStep([EMPTY, FULL, FULL, FULL], 3)).toBe(0);
    expect(nextActiveStep([FULL, FULL, FULL], 1)).toBe(1);
  });
  it('skips complete steps and counts partially filled ones as incomplete', () => {
    expect(nextActiveStep([FULL, FULL, [9, null, 8], EMPTY], 0)).toBe(2);
  });
});

describe('advanceAfterClick', () => {
  it('advances to the next empty step when the click completes the active chord', () => {
    const before = [[9, 8, null], EMPTY, EMPTY] as const;
    const after = clickMark(before, 0, 3, 5, 8);
    expect(advanceAfterClick(before, after, 0)).toBe(1);
  });
  it('stays when the active chord is still incomplete', () => {
    const before = [EMPTY, EMPTY] as const;
    const after = clickMark(before, 0, 3, 3, 9);
    expect(advanceAfterClick(before, after, 0)).toBe(0);
  });
  it('does not advance when moving a note inside an already complete chord', () => {
    const before = [FULL, EMPTY] as const;
    const after = clickMark(before, 0, 3, 3, 7);
    expect(advanceAfterClick(before, after, 0)).toBe(0);
  });
  it('stays when the click was ignored', () => {
    const before = [FULL, EMPTY] as const;
    expect(advanceAfterClick(before, before, 0)).toBe(0);
  });
  it('stays on the active step when completing the last empty chord', () => {
    const before = [FULL, [9, 8, null]] as const;
    const after = clickMark(before, 1, 3, 5, 8);
    expect(advanceAfterClick(before, after, 1)).toBe(1);
  });
});
