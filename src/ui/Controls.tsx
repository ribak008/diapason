import { preferredNoteName } from '../core/notes';
import { SCALES } from '../core/scales';
import { DisplayMode } from './highlights';

const ROOTS = Array.from({ length: 12 }, (_, pc) => pc);

export interface TheoryControlsProps {
  root: number;
  onRootChange: (root: number) => void;
  scaleId: string;
  onScaleChange: (scaleId: string) => void;
  mode: DisplayMode;
  onModeChange: (mode: DisplayMode) => void;
}

export function TheoryControls({
  root,
  onRootChange,
  scaleId,
  onScaleChange,
  mode,
  onModeChange,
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
      <LabelModeControl mode={mode} onModeChange={onModeChange} />
    </>
  );
}

export interface LabelModeControlProps {
  mode: DisplayMode;
  onModeChange: (mode: DisplayMode) => void;
}

export function LabelModeControl({ mode, onModeChange }: LabelModeControlProps) {
  return (
    <div className="control">
      <label htmlFor="labels-select">Etiquetas</label>
      <select
        id="labels-select"
        value={mode}
        onChange={(event) => onModeChange(event.target.value as DisplayMode)}
      >
        <option value="names">Nombres de notas</option>
        <option value="degrees">Grados de la escala</option>
        <option value="intervals">Intervalos</option>
      </select>
    </div>
  );
}

export interface FretCountControlProps {
  fretCount: 12 | 24;
  onFretCountChange: (fretCount: 12 | 24) => void;
}

export function FretCountControl({ fretCount, onFretCountChange }: FretCountControlProps) {
  return (
    <div className="control">
      <label htmlFor="frets-select">Trastes</label>
      <select
        id="frets-select"
        value={fretCount}
        onChange={(event) => onFretCountChange(event.target.value === '12' ? 12 : 24)}
      >
        <option value="24">24</option>
        <option value="12">12</option>
      </select>
    </div>
  );
}
