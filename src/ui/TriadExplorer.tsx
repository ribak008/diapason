import { useMemo, useState } from 'react';
import { PitchClass } from '../core/notes';
import {
  OPEN_TRIAD_STRING_SETS,
  PRACTICE_INVERSIONS,
  PRACTICE_QUALITIES,
  PracticeInversion,
  PracticeQuality,
  StringTriple,
  TRIAD_LAYOUTS,
  TRIAD_STRING_SETS,
  TriadLayout,
  openTriadShapes,
  rootNameFor,
  triadShapes,
} from '../core/practice';
import { Fretboard, FretboardShape } from './Fretboard';
import { DisplayMode, shapeHighlights } from './highlights';
import {
  INVERSION_NAMES,
  LAYOUT_NAMES,
  QUALITY_NAMES,
  capitalize,
  emptyShapeText,
  openStringSetLabel,
  stringSetLabel,
} from './practiceText';

const ROOTS: readonly PitchClass[] = Array.from({ length: 12 }, (_, pitchClass) => pitchClass);

export interface TriadExplorerProps {
  labelMode: DisplayMode;
  fretCount: 12 | 24;
}

/** Reference screen: the three inversions of one triad on one set of strings, closed or open, drawn together. */
export function TriadExplorer({ labelMode, fretCount }: TriadExplorerProps) {
  const [root, setRoot] = useState<PitchClass>(0);
  const [quality, setQuality] = useState<PracticeQuality>('maj');
  const [layout, setLayout] = useState<TriadLayout>('closed');
  /** Position in the list of sets of the current layout. */
  const [setIndex, setSetIndex] = useState(0);

  const shapesOn = (frets: 12 | 24) =>
    layout === 'open'
      ? openTriadShapes(root, quality, OPEN_TRIAD_STRING_SETS[setIndex] as StringTriple, frets)
      : triadShapes(root, quality, TRIAD_STRING_SETS[setIndex] as number, frets);
  const setLabels =
    layout === 'open' ? OPEN_TRIAD_STRING_SETS.map(openStringSetLabel) : TRIAD_STRING_SETS.map(stringSetLabel);

  const shapes = useMemo(() => shapesOn(fretCount), [root, quality, layout, setIndex, fretCount]);
  const highlights = useMemo(() => shapeHighlights(shapes, labelMode), [shapes, labelMode]);
  const boardShapes = useMemo(
    (): FretboardShape[] =>
      shapes.map((shape) => ({
        label: capitalize(INVERSION_NAMES[shape.inversion]),
        positions: shape.positions,
        starred: shape.inversion === 'root',
      })),
    [shapes],
  );
  const missing = PRACTICE_INVERSIONS.filter((inversion) => !shapes.some((shape) => shape.inversion === inversion));
  const existsHigher = (inversion: PracticeInversion) => shapesOn(24).some((shape) => shape.inversion === inversion);

  return (
    <section className="triad-explorer" aria-label="Explorador de tríadas">
      <div className="controls">
        <div className="control">
          <label htmlFor="triad-root-select">Raíz</label>
          <select
            id="triad-root-select"
            value={root}
            onChange={(event) => setRoot(Number(event.target.value))}
          >
            {ROOTS.map((pitchClass) => (
              <option key={pitchClass} value={pitchClass}>
                {rootNameFor(pitchClass, quality)}
              </option>
            ))}
          </select>
        </div>
        <div className="control">
          <label htmlFor="triad-quality-select">Tipo de acorde</label>
          <select
            id="triad-quality-select"
            value={quality}
            onChange={(event) => setQuality(event.target.value as PracticeQuality)}
          >
            {PRACTICE_QUALITIES.map((option) => (
              <option key={option} value={option}>
                {capitalize(QUALITY_NAMES[option])}
              </option>
            ))}
          </select>
        </div>
        <div className="control">
          <label htmlFor="triad-layout-select">Disposición</label>
          <select
            id="triad-layout-select"
            value={layout}
            onChange={(event) => {
              setLayout(event.target.value as TriadLayout);
              setSetIndex(0);
            }}
          >
            {TRIAD_LAYOUTS.map((option) => (
              <option key={option} value={option}>
                {capitalize(LAYOUT_NAMES[option])}
              </option>
            ))}
          </select>
        </div>
        <div className="control">
          <label htmlFor="triad-set-select">Grupo de cuerdas</label>
          <select
            id="triad-set-select"
            value={setIndex}
            onChange={(event) => setSetIndex(Number(event.target.value))}
          >
            {setLabels.map((label, index) => (
              <option key={label} value={index}>
                {label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <Fretboard fretCount={fretCount} highlights={highlights} shapes={boardShapes} />

      {missing.map((inversion) => (
        <p key={inversion} className="triad-empty">
          {emptyShapeText(inversion, layout, existsHigher(inversion))}
        </p>
      ))}
    </section>
  );
}
