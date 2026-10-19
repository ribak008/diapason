import { CIRCLE_POSITIONS, KeyMode, getKey, modeName } from '../core/keys';
import { CIRCLE_SIZE, INNER_RADIUS, OUTER_RADIUS, circlePoint } from './circleLayout';
import { signatureCount } from './keyText';

export interface CircleSelection {
  readonly position: number;
  readonly mode: KeyMode;
}

export interface CircleOfFifthsProps {
  selected: CircleSelection;
  onSelect: (selection: CircleSelection) => void;
}

const MODES: readonly KeyMode[] = ['major', 'minor'];

function relation(item: CircleSelection, selected: CircleSelection): string {
  if (item.mode === selected.mode && item.position === selected.position) return 'selected';
  if (item.position === selected.position) return 'relative';
  if (item.mode === selected.mode && item.position === (selected.position + 1) % 12) return 'dominant';
  if (item.mode === selected.mode && item.position === (selected.position + 11) % 12) {
    return 'subdominant';
  }
  return '';
}

function ariaLabel(position: number, mode: KeyMode): string {
  const key = getKey(position, mode);
  const also = key.alternateName ? ` (también ${key.alternateName} ${modeName(mode)})` : '';
  return `${key.name}, ${signatureCount(key.signature)}${also}`;
}

function visibleNames(position: number, mode: KeyMode): { main: string; alt: string | null } {
  const key = getKey(position, mode);
  const suffix = mode === 'minor' ? 'm' : '';
  return {
    main: key.tonic + suffix,
    alt: key.alternateName ? key.alternateName + suffix : null,
  };
}

export function CircleOfFifths({ selected, onSelect }: CircleOfFifthsProps) {
  return (
    <svg
      className="circle-of-fifths"
      viewBox={`0 0 ${CIRCLE_SIZE} ${CIRCLE_SIZE}`}
      role="group"
      aria-label="Círculo de quintas"
    >
      {MODES.flatMap((mode) =>
        CIRCLE_POSITIONS.map((position) => {
          const item: CircleSelection = { position, mode };
          const { x, y } = circlePoint(position, mode === 'major' ? OUTER_RADIUS : INNER_RADIUS);
          const { main, alt } = visibleNames(position, mode);
          const isSelected = relation(item, selected) === 'selected';
          return (
            <g
              key={`${mode}-${position}`}
              className={`circle-key ${mode} ${relation(item, selected)}`.trim()}
              role="button"
              tabIndex={0}
              aria-pressed={isSelected}
              aria-label={ariaLabel(position, mode)}
              onClick={() => onSelect(item)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault();
                  onSelect(item);
                }
              }}
            >
              <circle cx={x} cy={y} r={mode === 'major' ? 28 : 24} />
              <text className="circle-label" x={x} y={alt ? y - 6 : y}>
                {main}
              </text>
              {alt && (
                <text className="circle-alt" x={x} y={y + 9}>
                  {alt}
                </text>
              )}
            </g>
          );
        }),
      )}
    </svg>
  );
}
