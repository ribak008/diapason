import { preferredNoteName } from '../core/notes';
import { SCALES } from '../core/scales';
import { DisplayMode } from './highlights';
import { Segmented, type SegmentedOption } from './Segmented';

const ROOTS = Array.from({ length: 12 }, (_, pc) => pc);

export interface TheoryControlsProps {
  root: number;
  onRootChange: (root: number) => void;
  scaleId: string;
  onScaleChange: (scaleId: string) => void;
}

export function TheoryControls({
  root,
  onRootChange,
  scaleId,
  onScaleChange,
}: TheoryControlsProps) {
  return (
    <>
      <div className="control">
        <label htmlFor="root-select">Nota raíz</label>
        <select
          id="root-select"
          value={root}
          onChange={(event) => onRootChange(Number(event.target.value))}
        >
          {ROOTS.map((pc) => (
            <option key={pc} value={pc}>
              {preferredNoteName(pc)}
            </option>
          ))}
        </select>
      </div>
      <div className="control">
        <label htmlFor="scale-select">Escala</label>
        <select
          id="scale-select"
          value={scaleId}
          onChange={(event) => onScaleChange(event.target.value)}
        >
          <option value="">Una sola nota (sin escala)</option>
          {SCALES.map((scale) => (
            <option key={scale.id} value={scale.id}>
              {scale.name}
            </option>
          ))}
        </select>
      </div>
    </>
  );
}

const LABEL_OPTIONS: readonly SegmentedOption<DisplayMode>[] = [
  { value: 'names', label: 'Nombres de notas' },
  { value: 'degrees', label: 'Grados de la escala' },
  { value: 'intervals', label: 'Intervalos' },
];

const FRET_OPTIONS: readonly SegmentedOption<'12' | '24'>[] = [
  { value: '12', label: '12' },
  { value: '24', label: '24' },
];

export interface LabelModeControlProps {
  mode: DisplayMode;
  onModeChange: (mode: DisplayMode) => void;
}

export function LabelModeControl({ mode, onModeChange }: LabelModeControlProps) {
  return <Segmented label="Etiquetas" options={LABEL_OPTIONS} value={mode} onChange={onModeChange} />;
}

export interface FretCountControlProps {
  fretCount: 12 | 24;
  onFretCountChange: (fretCount: 12 | 24) => void;
}

export function FretCountControl({ fretCount, onFretCountChange }: FretCountControlProps) {
  return (
    <Segmented
      label="Trastes"
      options={FRET_OPTIONS}
      value={String(fretCount) as '12' | '24'}
      onChange={(value) => onFretCountChange(value === '12' ? 12 : 24)}
    />
  );
}
