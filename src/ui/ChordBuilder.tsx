import { useMemo, useState } from 'react';
import {
  ELEVENTH_CHOICES,
  EleventhChoice,
  Extensions,
  NINTH_CHOICES,
  NO_EXTENSIONS,
  NinthChoice,
  SEVENTH_CHOICES,
  SeventhChoice,
  THIRTEENTH_CHOICES,
  ThirteenthChoice,
  buildExtendedChord,
  distinctPitchTones,
  extensionWarnings,
} from '../core/extensions';
import { PitchClass } from '../core/notes';
import { PRACTICE_QUALITIES, PracticeQuality, rootNameFor } from '../core/practice';
import { ELEVENTH_TEXT, NINTH_TEXT, SEVENTH_TEXT, THIRTEENTH_TEXT, WARNING_TEXT } from './builderText';
import { Fretboard } from './Fretboard';
import { DisplayMode, computeChordHighlights } from './highlights';
import { QUALITY_NAMES, capitalize } from './practiceText';
import { ToneList } from './ToneList';

const ROOTS: readonly PitchClass[] = Array.from({ length: 12 }, (_, pitchClass) => pitchClass);

export interface ChordBuilderProps {
  labelMode: DisplayMode;
  fretCount: 12 | 24;
}

interface ChoiceSelectProps<T extends string> {
  id: string;
  label: string;
  value: T;
  choices: readonly T[];
  texts: Readonly<Record<T, string>>;
  onChange: (choice: T) => void;
}

function ChoiceSelect<T extends string>({ id, label, value, choices, texts, onChange }: ChoiceSelectProps<T>) {
  return (
    <div className="control">
      <label htmlFor={id}>{label}</label>
      <select id={id} value={value} onChange={(event) => onChange(event.target.value as T)}>
        {choices.map((choice) => (
          <option key={choice} value={choice}>
            {texts[choice]}
          </option>
        ))}
      </select>
    </div>
  );
}

/** Free chord builder: a root, a base type and the 7th, 9th, 11th and 13th, drawn everywhere on the neck. */
export function ChordBuilder({ labelMode, fretCount }: ChordBuilderProps) {
  const [root, setRoot] = useState<PitchClass>(0);
  const [quality, setQuality] = useState<PracticeQuality>('maj');
  const [extensions, setExtensions] = useState<Extensions>(NO_EXTENSIONS);

  const chord = useMemo(
    () => buildExtendedChord(rootNameFor(root, quality), quality, extensions),
    [root, quality, extensions],
  );
  const warnings = extensionWarnings(quality, extensions);
  // A pitch class shared by two tones (for example `#9` over a minor third) is one key on the neck: draw one dot.
  const highlights = useMemo(
    () => computeChordHighlights(distinctPitchTones(chord.tones), labelMode, fretCount),
    [chord, labelMode, fretCount],
  );

  return (
    <section className="chord-builder" aria-label="Constructor de acordes">
      <div className="controls">
        <div className="control">
          <label htmlFor="builder-root-select">Raíz</label>
          <select
            id="builder-root-select"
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
          <label htmlFor="builder-quality-select">Tipo base</label>
          <select
            id="builder-quality-select"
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
        <ChoiceSelect<SeventhChoice>
          id="builder-seventh-select"
          label="Séptima"
          value={extensions.seventh}
          choices={SEVENTH_CHOICES}
          texts={SEVENTH_TEXT}
          onChange={(seventh) => setExtensions((previous) => ({ ...previous, seventh }))}
        />
        <ChoiceSelect<NinthChoice>
          id="builder-ninth-select"
          label="Novena"
          value={extensions.ninth}
          choices={NINTH_CHOICES}
          texts={NINTH_TEXT}
          onChange={(ninth) => setExtensions((previous) => ({ ...previous, ninth }))}
        />
        <ChoiceSelect<EleventhChoice>
          id="builder-eleventh-select"
          label="Oncena"
          value={extensions.eleventh}
          choices={ELEVENTH_CHOICES}
          texts={ELEVENTH_TEXT}
          onChange={(eleventh) => setExtensions((previous) => ({ ...previous, eleventh }))}
        />
        <ChoiceSelect<ThirteenthChoice>
          id="builder-thirteenth-select"
          label="Trecena"
          value={extensions.thirteenth}
          choices={THIRTEENTH_CHOICES}
          texts={THIRTEENTH_TEXT}
          onChange={(thirteenth) => setExtensions((previous) => ({ ...previous, thirteenth }))}
        />
      </div>

      <h2 className="builder-name">{chord.name}</h2>
      <ToneList name={chord.name} tones={chord.tones} />
      {warnings.map((warning) => (
        <p key={warning} className="builder-warning" role="status">
          {WARNING_TEXT[warning]}
        </p>
      ))}

      <Fretboard fretCount={fretCount} highlights={highlights} />
    </section>
  );
}
