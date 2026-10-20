import { useMemo, useState } from 'react';
import { PitchClass } from '../core/notes';
import {
  PRACTICE_INVERSIONS,
  PRACTICE_QUALITIES,
  PracticeQuality,
  TRIAD_STRING_SETS,
  rootNameFor,
  triadShapes,
} from '../core/practice';
import { Fretboard, FretboardShape } from './Fretboard';
import { DisplayMode, shapeHighlights } from './highlights';
import { INVERSION_NAMES, QUALITY_NAMES, capitalize, emptyShapeText, stringSetLabel } from './practiceText';

const ROOTS: readonly PitchClass[] = Array.from({ length: 12 }, (_, pitchClass) => pitchClass);

export interface TriadExplorerProps {
  labelMode: DisplayMode;
  fretCount: 12 | 24;
}

/** Reference screen: the three inversions of one triad on one set of adjacent strings, drawn together. */
export function TriadExplorer({ labelMode, fretCount }: TriadExplorerProps) {
  const [root, setRoot] = useState<PitchClass>(0);
  const [quality, setQuality] = useState<PracticeQuality>('maj');
  const [stringSet, setStringSet] = useState<number>(TRIAD_STRING_SETS[0] as number);

  const shapes = useMemo(() => triadShapes(root, quality, stringSet, fretCount), [root, quality, stringSet, fretCount]);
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
          <label htmlFor="triad-set-select">Grupo de cuerdas</label>
          <select
            id="triad-set-select"
            value={stringSet}
            onChange={(event) => setStringSet(Number(event.target.value))}
          >
            {TRIAD_STRING_SETS.map((lowestString) => (
              <option key={lowestString} value={lowestString}>
                {stringSetLabel(lowestString)}
              </option>
            ))}
          </select>
        </div>
      </div>

      <Fretboard fretCount={fretCount} highlights={highlights} shapes={boardShapes} />

      {missing.map((inversion) => (
        <p key={inversion} className="triad-empty">
          {emptyShapeText(inversion)}
        </p>
      ))}
    </section>
  );
}
