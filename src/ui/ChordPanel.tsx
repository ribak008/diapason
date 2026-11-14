import { ChordCandidate, Inversion } from '../core/chords';
import { ToneList } from './ToneList';
import { Button } from './Button';

export interface ChordPanelProps {
  candidates: readonly ChordCandidate[];
  /** Distinct sounding pitch classes; picks the wording of the empty state. */
  soundingCount?: number;
  canClear: boolean;
  onClear: () => void;
}

const INVERSION_LABELS: Readonly<Record<Inversion, string>> = {
  root: 'Posición fundamental',
  first: 'Primera inversión',
  second: 'Segunda inversión',
  third: 'Tercera inversión',
  other: 'Otra nota en el bajo',
};

export function ChordPanel({ candidates, soundingCount = 0, canClear, onClear }: ChordPanelProps) {
  const [best, ...alternatives] = candidates;
  return (
    <section className="chord-panel" aria-label="Acorde detectado">
      {best ? (
        <>
          <p className="chord-best">{best.name}</p>
          <p className="chord-inversion">{INVERSION_LABELS[best.inversion]}</p>
          <ToneList name={best.name} tones={best.tones} />
          {alternatives.map((alt) => (
            <details key={alt.name} className="chord-alt">
              <summary>{alt.name}</summary>
              <p className="chord-inversion">{INVERSION_LABELS[alt.inversion]}</p>
              <ToneList name={alt.name} tones={alt.tones} />
            </details>
          ))}
        </>
      ) : (
        <p className="chord-empty">
          {soundingCount >= 2
            ? 'No se detectó ningún acorde. Estas notas no forman un acorde conocido.'
            : 'No se detectó ningún acorde. Marca al menos dos notas distintas.'}
        </p>
      )}
      <Button onClick={onClear} disabled={!canClear}>
        Borrar digitación
      </Button>
    </section>
  );
}
