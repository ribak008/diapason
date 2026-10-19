import { ChordTone } from '../core/chords';

export interface ToneListProps {
  name: string;
  tones: readonly ChordTone[];
}

export function ToneList({ name, tones }: ToneListProps) {
  return (
    <ul className="chord-tones" aria-label={`Tones of ${name}`}>
      {tones.map((tone) => (
        <li key={tone.pitchClass} className="chord-tone">
          <span className="tone-note">{tone.note}</span>
          <span className="tone-degree">{tone.degree}</span>
          <span className="tone-interval">{tone.interval}</span>
        </li>
      ))}
    </ul>
  );
}
