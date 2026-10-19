/** Pure geometry for the circle of fifths. Position 0 is at the top; positions run clockwise. */
export interface Point {
  readonly x: number;
  readonly y: number;
}

export const CIRCLE_SIZE = 400;
export const OUTER_RADIUS = 160;
export const INNER_RADIUS = 100;

export function circlePoint(position: number, radius: number, size: number = CIRCLE_SIZE): Point {
  const angle = ((position * 30 - 90) * Math.PI) / 180;
  const center = size / 2;
  return { x: center + radius * Math.cos(angle), y: center + radius * Math.sin(angle) };
}
