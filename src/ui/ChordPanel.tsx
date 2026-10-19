import { ChordCandidate, Inversion } from '../core/chords';

export interface ChordPanelProps {
  candidates: readonly ChordCandidate[];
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

function Tones({ candidate }: { candidate: ChordCandidate }) {
  return (
    <ul className="chord-tones" aria-label={`Tones of ${candidate.name}`}>
      {candidate.tones.map((tone) => (
        <li key={tone.pitchClass} className="chord-tone">
          <span className="tone-note">{tone.note}</span>
          <span className="tone-degree">{tone.degree}</span>
          <span className="tone-interval">{tone.interval}</span>
        </li>
      ))}
    </ul>
  );
}

export function ChordPanel({ candidates, canClear, onClear }: ChordPanelProps) {
  const [best, ...alternatives] = candidates;
  return (
    <section className="chord-panel" aria-label="Detected chord">
      {best ? (
        <>
          <p className="chord-best">{best.name}</p>
          <p className="chord-inversion">{INVERSION_LABELS[best.inversion]}</p>
          <Tones candidate={best} />
          {alternatives.map((alt) => (
            <details key={alt.name} className="chord-alt">
              <summary>{alt.name}</summary>
              <p className="chord-inversion">{INVERSION_LABELS[alt.inversion]}</p>
              <Tones candidate={alt} />
            </details>
          ))}
        </>
      ) : (
        <p className="chord-empty">No chord detected. Set at least two different notes.</p>
      )}
      <button type="button" onClick={onClear} disabled={!canClear}>
        Clear voicing
      </button>
    </section>
  );
}
