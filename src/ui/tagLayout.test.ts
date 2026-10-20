import { describe, expect, it } from 'vitest';
import { PRACTICE_QUALITIES, TRIAD_STRING_SETS, triadShapes } from '../core/practice';
import { noteCenterX } from './geometry';
import { INVERSION_NAMES, capitalize } from './practiceText';
import { TAG_CHAR_WIDTH, TAG_ROWS, TagSource, layoutTags } from './tagLayout';

const BOARD_WIDTH = 1000;
const MIN_X = -50;
const MAX_X = 1020;

const shape = (label: string, ...frets: number[]) => ({ label, positions: frets.map((fret) => ({ fret })) });
const layout = (shapes: readonly TagSource[], fretCount: 12 | 24 = 12) =>
  layoutTags(shapes, fretCount, BOARD_WIDTH, MIN_X, MAX_X);

describe('layoutTags', () => {
  it('centres a tag over the three dots of its shape, on the first row', () => {
    const [tag] = layout([shape('Primera inversión', 5, 4, 2)]);
    const expected = ([5, 4, 2] as const).reduce((sum, fret) => sum + noteCenterX(fret, 12, BOARD_WIDTH), 0) / 3;
    expect(tag?.x).toBeCloseTo(expected, 10);
    expect(tag?.row).toBe(0);
  });

  it('keeps a tag inside the board when its shape sits at the nut or at the last fret', () => {
    const label = 'Posición fundamental';
    const half = (label.length * TAG_CHAR_WIDTH) / 2;
    const [atNut] = layout([shape(label, 0, 0, 0)]);
    const [atEnd] = layout([shape(label, 12, 12, 12)]);
    expect((atNut?.x as number) - half).toBeGreaterThanOrEqual(MIN_X);
    expect((atEnd?.x as number) + half).toBeLessThanOrEqual(MAX_X);
    expect(atNut?.x).toBeGreaterThan(noteCenterX(0, 12, BOARD_WIDTH));
  });

  it('keeps tags that do not touch on the same row', () => {
    const rows = layout([shape('Segunda inversión', 2, 2, 2), shape('Segunda inversión', 11, 11, 11)]).map((t) => t.row);
    expect(rows).toEqual([0, 0]);
  });

  it('puts the right-hand one of two touching tags on a second row and keeps the input order', () => {
    const rows = layout([shape('Primera inversión', 6, 6, 6), shape('Primera inversión', 5, 5, 5)]).map((t) => t.row);
    expect(rows).toEqual([1, 0]);
  });

  it('reuses the first row once the tags before it have ended', () => {
    const rows = layout([
      shape('Primera inversión', 3, 3, 3),
      shape('Primera inversión', 4, 4, 4),
      shape('Primera inversión', 11, 11, 11),
    ]).map((t) => t.row);
    expect(rows).toEqual([0, 1, 0]);
  });

  it('never needs more rows than the board reserves, and one row on 12 frets, for every triad', () => {
    let secondRowOn24 = 0;
    for (const fretCount of [12, 24] as const) {
      for (let pitchClass = 0; pitchClass < 12; pitchClass++) {
        for (const quality of PRACTICE_QUALITIES) {
          for (const set of TRIAD_STRING_SETS) {
            const shapes = triadShapes(pitchClass, quality, set, fretCount).map((s) => ({
              label: capitalize(INVERSION_NAMES[s.inversion]),
              positions: s.positions,
            }));
            const rows = layoutTags(shapes, fretCount, BOARD_WIDTH, MIN_X, MAX_X).map((t) => t.row);
            const where = `pitch class ${pitchClass} ${quality} set ${set} frets ${fretCount}`;
            expect(Math.max(...rows), where).toBeLessThan(TAG_ROWS);
            if (fretCount === 12) expect(Math.max(...rows), where).toBe(0);
            if (fretCount === 24 && Math.max(...rows) > 0) secondRowOn24++;
          }
        }
      }
    }
    expect(secondRowOn24).toBeGreaterThan(0);
  });

  describe('starred tags', () => {
    const starred = (label: string, ...frets: number[]) => ({ ...shape(label, ...frets), starred: true });

    it('treats a starred tag as two characters wider, so a neighbour that just fit is pushed to the second row', () => {
      const gap = noteCenterX(5, 12, BOARD_WIDTH) - noteCenterX(3, 12, BOARD_WIDTH);
      const label = 'x'.repeat(Math.floor((gap - 6) / TAG_CHAR_WIDTH)); // the widest label that still fits next to its neighbour
      expect(layout([shape(label, 3), shape(label, 5)]).map((tag) => tag.row)).toEqual([0, 0]);
      expect(layout([starred(label, 3), shape(label, 5)]).map((tag) => tag.row)).toEqual([0, 1]);
    });

    it('keeps a starred tag inside the board at the nut and at the last fret', () => {
      const label = 'Posición fundamental';
      const half = ((label.length + 2) * TAG_CHAR_WIDTH) / 2;
      const [atNut] = layout([starred(label, 0, 0, 0)]);
      const [atEnd] = layout([starred(label, 12, 12, 12)]);
      expect((atNut?.x as number) - half).toBeGreaterThanOrEqual(MIN_X);
      expect((atEnd?.x as number) + half).toBeLessThanOrEqual(MAX_X);
    });

    it('does not change the layout of unstarred tags', () => {
      const plain = layout([shape('Primera inversión', 5, 4, 2)]);
      expect(layout([{ ...shape('Primera inversión', 5, 4, 2), starred: false }])).toEqual(plain);
    });
  });
});
