import { describe, expect, it } from 'vitest';
import { CIRCLE_SIZE, circlePoint } from './circleLayout';

const CENTER = CIRCLE_SIZE / 2;

describe('circlePoint', () => {
  it('puts position 0 at the top', () => {
    const p = circlePoint(0, 100);
    expect(p.x).toBeCloseTo(CENTER);
    expect(p.y).toBeCloseTo(CENTER - 100);
  });
  it('runs clockwise: 3 right, 6 bottom, 9 left', () => {
    const right = circlePoint(3, 100);
    expect(right.x).toBeCloseTo(CENTER + 100);
    expect(right.y).toBeCloseTo(CENTER);
    const bottom = circlePoint(6, 100);
    expect(bottom.x).toBeCloseTo(CENTER);
    expect(bottom.y).toBeCloseTo(CENTER + 100);
    const left = circlePoint(9, 100);
    expect(left.x).toBeCloseTo(CENTER - 100);
    expect(left.y).toBeCloseTo(CENTER);
  });
  it('keeps the requested radius for every position', () => {
    for (let position = 0; position < 12; position++) {
      const { x, y } = circlePoint(position, 160);
      expect(Math.hypot(x - CENTER, y - CENTER)).toBeCloseTo(160);
    }
  });
});
