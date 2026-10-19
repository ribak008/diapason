import { ChordCandidate, Inversion } from '../core/chords';
import { ToneList } from './ToneList';

export interface ChordPanelProps {
  candidates: readonly ChordCandidate[];
  /** Distinct sounding pitch classes; picks the wording of the empty state. */
  soundingCount?: number;
  canClear: boolean;
  onClear: () => void;
}

const INVERSION_LABELS: Readonly<Record<Inversion, string>> = {
  root: 'Root position',
  first: '1st inversion',
  second: '2nd inversion',
  third: '3rd inversion',
  other: 'Other bass note',
};

export function ChordPanel({ candidates, soundingCount = 0, canClear, onClear }: ChordPanelProps) {
  const [best, ...alternatives] = candidates;
  return (
    <section className="chord-panel" aria-label="Detected chord">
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
            ? 'No chord detected. These notes do not match a known chord.'
            : 'No chord detected. Set at least two different notes.'}
        </p>
      )}
      <button type="button" onClick={onClear} disabled={!canClear}>
        Clear voicing
      </button>
    </section>
  );
}
