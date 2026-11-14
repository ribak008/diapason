import { pitchClassOf, preferredNoteName } from '../core/notes';
import { FretPosition } from '../core/fretboard';
import { STANDARD_GUITAR } from '../core/tuning';
import {
  fretLabelFrets,
  fretLineX,
  markerFrets,
  noteCenterX,
  OPEN_COLUMN_X,
  stringY,
} from './geometry';
import { HighlightedPosition } from './highlights';
import { PlacedTag, TAG_OFFSET, TAG_ROWS, TAG_ROW_HEIGHT, layoutTags } from './tagLayout';
import { OpenMark } from './voicingState';

const BOARD_WIDTH = 1000;
const BOARD_HEIGHT = 150;
/** Lightning bolt about 12 wide and 22 tall, centred on the origin. */
const BOLT_PATH = 'M2 -11 L-6 2 L-1 2 L-3 11 L6 -2 L1 -2 Z';
const PAD_LEFT = 50;
const PAD_RIGHT = 20;
const PAD_TOP = 24;
// Room for the shape tags (two rows of text above the highest string, see tagLayout.ts); reserved only when shapes are given.
const PAD_TOP_WITH_TAGS = TAG_OFFSET + TAG_ROW_HEIGHT * (TAG_ROWS - 1) + 10;
const DOT_RADIUS = 14;
const RING_RADIUS = DOT_RADIUS + 2;
// Sits below the ring of the lowest string with room to spare.
const FRET_NUMBER_Y_OFFSET = RING_RADIUS + 18;
// Keeps the fret numbers (about 12 tall) inside the viewBox.
const PAD_BOTTOM = FRET_NUMBER_Y_OFFSET + 22;
const OCTAVE_FRETS: readonly number[] = [12, 24];
/** Stroke width by guitarist string number: 1 for string 1 (highest-pitched), growing by 0.45 per string. */
const stringWidth = (n: number) => 1 + (n - 1) * 0.45;
const WOUND_FROM_STRING = 4;
const HIT_HEIGHT = 24;
const STRING_COUNT = STANDARD_GUITAR.strings.length;
const STRING_INDEXES = Array.from({ length: STRING_COUNT }, (_, i) => i);

export interface FretboardShape {
  /** Text tag drawn above the shape. */
  readonly label: string;
  /** Draws a decorative gold star before the label. */
  readonly starred?: boolean;
  /** Core positions of the shape (0 = lowest string), at least one. */
  readonly positions: readonly { readonly string: number; readonly fret: number }[];
}

export interface FretboardProps {
  fretCount: 12 | 24;
  highlights: readonly HighlightedPosition[];
  /** Shapes drawn as an outline under the dots plus a text tag; the notes themselves come from `highlights`. */
  shapes?: readonly FretboardShape[];
  /** Dashed, unlabelled circles for notes that are no longer sounding, e.g. the previous chord. */
  ghosts?: readonly FretPosition[];
  openMarks?: readonly OpenMark[];
  onPositionClick?: (string: number, fret: number) => void;
}

function stringName(string: number): string {
  return preferredNoteName(pitchClassOf(STANDARD_GUITAR.strings[string] as number));
}

function hitLabel(string: number, fret: number): string {
  const base = `Cuerda ${STRING_COUNT - string} (${stringName(string)})`;
  return fret === 0 ? `${base}, al aire` : `${base}, traste ${fret}`;
}

export function Fretboard({ fretCount, highlights, shapes, ghosts, openMarks, onPositionClick }: FretboardProps) {
  const lineX = (fret: number) => fretLineX(fret, fretCount, BOARD_WIDTH);
  const centerX = (fret: number) => noteCenterX(fret, fretCount, BOARD_WIDTH);
  const y = (string: number) => stringY(string, STRING_COUNT, BOARD_HEIGHT);
  const padTop = shapes ? PAD_TOP_WITH_TAGS : PAD_TOP;
  const tags: PlacedTag[] = shapes ? layoutTags(shapes, fretCount, BOARD_WIDTH, -PAD_LEFT, BOARD_WIDTH + PAD_RIGHT) : [];

  const hitTargets = onPositionClick
    ? STRING_INDEXES.flatMap((string) =>
        [0, ...fretLabelFrets(fretCount)].map((fret) => {
          const x = fret === 0 ? OPEN_COLUMN_X - 14 : lineX(fret - 1);
          const width = fret === 0 ? 28 : lineX(fret) - lineX(fret - 1);
          return (
            <rect
              key={`hit-${string}-${fret}`}
              className="hit"
              role="button"
              tabIndex={0}
              aria-label={hitLabel(string, fret)}
              x={x}
              y={y(string) - HIT_HEIGHT / 2}
              width={width}
              height={HIT_HEIGHT}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => onPositionClick(string, fret)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault();
                  onPositionClick(string, fret);
                }
              }}
            />
          );
        }),
      )
    : null;

  return (
    <svg
      className="fretboard"
      viewBox={`${-PAD_LEFT} ${-padTop} ${BOARD_WIDTH + PAD_LEFT + PAD_RIGHT} ${
        BOARD_HEIGHT + padTop + PAD_BOTTOM
      }`}
      role="group"
      aria-label="Diapasón de guitarra"
    >
      {markerFrets(fretCount).map(({ fret, double }) => {
        const x = (lineX(fret - 1) + lineX(fret)) / 2;
        const ys = double ? [BOARD_HEIGHT * 0.25, BOARD_HEIGHT * 0.75] : [BOARD_HEIGHT / 2];
        return ys.map((cy) => (
          <path
            key={`inlay-${fret}-${cy}`}
            className="inlay"
            d={BOLT_PATH}
            transform={`translate(${x} ${cy})`}
            aria-hidden="true"
          />
        ));
      })}

      {Array.from({ length: fretCount + 1 }, (_, fret) => (
        <line
          key={`fret-${fret}`}
          className={fret === 0 ? 'nut' : OCTAVE_FRETS.includes(fret) ? 'fret-line octave' : 'fret-line'}
          x1={lineX(fret)}
          x2={lineX(fret)}
          y1={0}
          y2={BOARD_HEIGHT}
        />
      ))}

      {STRING_INDEXES.map((string) => {
        const n = STRING_COUNT - string;
        return (
          <line
            key={`string-${string}`}
            className={n >= WOUND_FROM_STRING ? 'string-line wound' : 'string-line'}
            data-string={n}
            strokeWidth={stringWidth(n)}
            x1={0}
            x2={BOARD_WIDTH}
            y1={y(string)}
            y2={y(string)}
          />
        );
      })}

      {fretLabelFrets(fretCount).map((fret) => (
        <text
          key={`num-${fret}`}
          className={OCTAVE_FRETS.includes(fret) ? 'fret-number octave' : 'fret-number'}
          x={centerX(fret)}
          y={BOARD_HEIGHT + FRET_NUMBER_Y_OFFSET}
        >
          {fret}
        </text>
      ))}

      {openMarks?.map((mark, string) => {
        if (mark === 'unset') return null;
        return mark === 'open' ? (
          <circle
            key={`mark-${string}`}
            className="open-mark open"
            cx={OPEN_COLUMN_X}
            cy={y(string)}
            r={7}
          />
        ) : (
          <text key={`mark-${string}`} className="open-mark muted" x={OPEN_COLUMN_X} y={y(string)}>
            ×
          </text>
        );
      })}

      {shapes?.map(({ positions }, index) => (
        <path
          key={`outline-${index}`}
          className="shape-outline"
          aria-hidden="true"
          fill="none"
          d={positions
            .map(({ string, fret }, i) => `${i === 0 ? 'M' : 'L'}${centerX(fret)} ${y(string)}`)
            .join(' ')}
        />
      ))}

      {ghosts?.map(({ string, fret }) => (
        <circle
          key={`ghost-${string}-${fret}`}
          className="ghost-dot"
          aria-hidden="true"
          cx={centerX(fret)}
          cy={y(string)}
          r={DOT_RADIUS}
        />
      ))}

      {highlights.map(({ string, fret, label, role, marked, variant }) => (
        <g key={`dot-${string}-${fret}`} className={variant ? `note-dot ${role} ${variant}` : `note-dot ${role}`}>
          <circle cx={centerX(fret)} cy={y(string)} r={DOT_RADIUS} />
          {marked && <circle className="note-ring" cx={centerX(fret)} cy={y(string)} r={RING_RADIUS} />}
          <text x={centerX(fret)} y={y(string)}>
            {label}
          </text>
        </g>
      ))}

      {shapes?.map(({ label, positions, starred }, index) => {
        const tag = tags[index] as PlacedTag;
        const highest = Math.min(...positions.map(({ string }) => y(string)));
        return (
          <text
            key={`tag-${index}`}
            className="shape-tag"
            x={tag.x}
            y={highest - TAG_OFFSET - Math.min(tag.row, TAG_ROWS - 1) * TAG_ROW_HEIGHT}
          >
            {starred && (
              <tspan className="shape-star" aria-hidden="true">
                {'★ '}
              </tspan>
            )}
            {label}
          </text>
        );
      })}

      {hitTargets}
    </svg>
  );
}
