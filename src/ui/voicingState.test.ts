import { describe, expect, it } from 'vitest';
import {
  EMPTY_VOICING_STATE,
  cycleOpenString,
  openMarks,
  toVoicing,
  toggleFret,
  voicingHighlights,
} from './voicingState';

describe('EMPTY_VOICING_STATE', () => {
  it('has six unset strings', () => {
    expect(EMPTY_VOICING_STATE).toEqual([null, null, null, null, null, null]);
  });
});

describe('toggleFret', () => {
  it('sets a fret on a string', () => {
    expect(toggleFret(EMPTY_VOICING_STATE, 1, 3)).toEqual([null, 3, null, null, null, null]);
  });

  it('replaces the fret on the same string (one fret per string)', () => {
    const s = toggleFret(EMPTY_VOICING_STATE, 1, 3);
    expect(toggleFret(s, 1, 5)).toEqual([null, 5, null, null, null, null]);
  });

  it('clears the string when the same fret is clicked again', () => {
    const s = toggleFret(EMPTY_VOICING_STATE, 1, 3);
    expect(toggleFret(s, 1, 3)).toEqual(EMPTY_VOICING_STATE);
  });

  it('overrides open and muted states', () => {
    const open = cycleOpenString(EMPTY_VOICING_STATE, 2);
    expect(toggleFret(open, 2, 4)[2]).toBe(4);
    const muted = cycleOpenString(open, 2);
    expect(toggleFret(muted, 2, 4)[2]).toBe(4);
  });

  it('does not mutate its input', () => {
    const before = [...EMPTY_VOICING_STATE];
    toggleFret(EMPTY_VOICING_STATE, 0, 1);
    expect(EMPTY_VOICING_STATE).toEqual(before);
  });
});

describe('cycleOpenString', () => {
  it('cycles unset -> open -> muted -> unset', () => {
    const open = cycleOpenString(EMPTY_VOICING_STATE, 3);
    expect(open[3]).toBe(0);
    const muted = cycleOpenString(open, 3);
    expect(muted[3]).toBe('x');
    const unset = cycleOpenString(muted, 3);
    expect(unset[3]).toBeNull();
  });

  it('turns a fretted string into open', () => {
    const fretted = toggleFret(EMPTY_VOICING_STATE, 3, 7);
    expect(cycleOpenString(fretted, 3)[3]).toBe(0);
  });
});

describe('toVoicing', () => {
  it('treats muted and unset strings as null', () => {
    expect(toVoicing([0, 'x', null, 2, 3, 2])).toEqual([0, null, null, 2, 3, 2]);
  });
});

describe('openMarks', () => {
  it('maps the state to open / muted / unset', () => {
    expect(openMarks([0, 'x', null, 2, 3, 2])).toEqual([
      'open',
      'muted',
      'unset',
      'unset',
      'unset',
      'unset',
    ]);
  });
});

describe('voicingHighlights', () => {
  it('returns fretted and open notes labelled by name', () => {
    // Open A string (A) and fret 2 on D string (E).
    const result = voicingHighlights([null, 0, 2, null, null, null], null);
    expect(result).toContainEqual({ string: 1, fret: 0, label: 'A', role: 'other' });
    expect(result).toContainEqual({ string: 2, fret: 2, label: 'E', role: 'other' });
    expect(result).toHaveLength(2);
  });

  it('marks the notes matching the detected root', () => {
    const result = voicingHighlights([null, 0, 2, null, null, null], 9);
    expect(result.find((h) => h.string === 1)?.role).toBe('root');
    expect(result.find((h) => h.string === 2)?.role).toBe('other');
  });

  it('skips muted and unset strings', () => {
    expect(voicingHighlights(['x', null, null, null, null, null], null)).toEqual([]);
  });

  it('uses the supplied labels and falls back to the default names', () => {
    // D string fret 2 = E (pc 4); G string fret 1 = Ab (pc 8).
    const labels = new Map([[4, 'Fb']]);
    const result = voicingHighlights([null, null, 2, 1, null, null], null, labels);
    expect(result.find((h) => h.string === 2)?.label).toBe('Fb');
    expect(result.find((h) => h.string === 3)?.label).toBe('Ab');
    expect(voicingHighlights([null, null, 2, null, null, null], null)[0]?.label).toBe('E');
  });
});
