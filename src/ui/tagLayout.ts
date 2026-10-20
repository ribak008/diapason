import { noteCenterX } from './geometry';

/** Estimated width of one character of a shape tag (11px semi-bold sans-serif), in board units. */
export const TAG_CHAR_WIDTH = 6.5;
/** Characters a star adds to a tag (the star and the space after it). */
const STAR_CHARS = 2;
/** Clear space kept between two tags on the same row. */
export const TAG_GAP = 6;
/** Clear space kept between a tag and the edge of the drawing. */
const EDGE_MARGIN = 2;
/** Rows of tags the board reserves room for. */
export const TAG_ROWS = 2;
/** Vertical distance between two rows of tags. */
export const TAG_ROW_HEIGHT = 16;
/** Distance from the highest string of a shape up to the centre of its tag on the first row. */
export const TAG_OFFSET = 24;

export interface TagSource {
  readonly label: string;
  /** The tag carries a star before its label, which makes it two characters wider. */
  readonly starred?: boolean;
  /** At least one position. */
  readonly positions: readonly { readonly fret: number }[];
}

export interface PlacedTag {
  /** Centre of the tag. */
  readonly x: number;
  /** 0 = nearest to the board. */
  readonly row: number;
}

/**
 * Where the tag of each shape goes: centred over the dots of its shape, pulled inside [minX, maxX], and moved up
 * to the next row when it would touch a tag on the row below. The result has the order of `shapes`.
 */
export function layoutTags(
  shapes: readonly TagSource[],
  fretCount: number,
  boardWidth: number,
  minX: number,
  maxX: number,
): PlacedTag[] {
  const boxes = shapes.map((shape) => {
    const chars = shape.label.length + (shape.starred ? STAR_CHARS : 0);
    const half = (chars * TAG_CHAR_WIDTH) / 2;
    const centre =
      shape.positions.reduce((sum, p) => sum + noteCenterX(p.fret, fretCount, boardWidth), 0) / shape.positions.length;
    const x = Math.min(Math.max(centre, minX + EDGE_MARGIN + half), maxX - EDGE_MARGIN - half);
    return { x, half };
  });

  const rows: number[] = new Array<number>(shapes.length).fill(0);
  const rowEnds: number[] = []; // right edge of the last tag placed on each row
  const leftToRight = boxes.map((_, index) => index).sort((a, b) => (boxes[a]?.x as number) - (boxes[b]?.x as number));
  for (const index of leftToRight) {
    const { x, half } = boxes[index] as { x: number; half: number };
    let row = 0;
    while (row < rowEnds.length && x - half < (rowEnds[row] as number) + TAG_GAP) row++;
    rowEnds[row] = x + half;
    rows[index] = row;
  }
  return boxes.map(({ x }, index) => ({ x, row: rows[index] as number }));
}
