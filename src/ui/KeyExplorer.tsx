import { useMemo, useState } from 'react';
import { DegreeInfo, HarmonyChord, explanationFor, getDegrees } from '../core/harmony';
import { KeyRef, getKey, modeName } from '../core/keys';
import { getScale } from '../core/scales';
import { CircleOfFifths, CircleSelection } from './CircleOfFifths';
import { Fretboard } from './Fretboard';
import { DisplayMode, computeChordHighlights, computeHighlights } from './highlights';
import { signatureDetail } from './keyText';
import { ToneList } from './ToneList';

export interface KeyExplorerProps {
  selection: CircleSelection;
  onSelect: (selection: CircleSelection) => void;
  labelMode: DisplayMode;
  fretCount: 12 | 24;
}

type ChordChoice = { kind: 'triad' } | { kind: 'seventh' } | { kind: 'idea'; id: string };

interface Choice {
  degree: number;
  chord: ChordChoice | null;
}

const keyLabel = (ref: KeyRef) => `${ref.tonic} ${modeName(ref.mode)}`;

function chosenChord(degree: DegreeInfo | undefined, chord: ChordChoice | null): HarmonyChord | null {
  if (!degree || !chord) return null;
  if (chord.kind === 'triad') return degree.triad;
  if (chord.kind === 'seventh') return degree.seventh;
  return degree.ideas.find((idea) => idea.id === chord.id) ?? null;
}

export function KeyExplorer({ selection, onSelect, labelMode, fretCount }: KeyExplorerProps) {
  const key = getKey(selection.position, selection.mode);
  const keyId = `${selection.mode}-${selection.position}`;
  const [choice, setChoice] = useState<Choice | null>(null);
  const [prevKeyId, setPrevKeyId] = useState(keyId);
  if (prevKeyId !== keyId) {
    // The chosen chord belongs to one key: clear it as soon as the key changes.
    setPrevKeyId(keyId);
    setChoice(null);
  }
  const active = choice;

  const degrees = useMemo(
    () => getDegrees(selection.position, selection.mode),
    [selection.position, selection.mode],
  );
  const activeDegree = active ? degrees.find((d) => d.degree === active.degree) : undefined;
  const chord = chosenChord(activeDegree, active?.chord ?? null);
  const explanation = explanationFor(selection.mode);

  // A string tonic fixes the spelling (D# minor stays D# minor).
  const keyHighlights = useMemo(
    () =>
      computeHighlights(
        key.tonic,
        getScale(selection.mode === 'major' ? 'major' : 'natural-minor'),
        labelMode,
        fretCount,
      ),
    [key.tonic, selection.mode, labelMode, fretCount],
  );
  const highlights = chord ? computeChordHighlights(chord.tones, labelMode, fretCount) : keyHighlights;

  const choose = (degree: number, chordChoice: ChordChoice | null) =>
    setChoice({ degree, chord: chordChoice });
  const isChosen = (degree: number, kind: 'triad' | 'seventh') =>
    active?.degree === degree && active.chord?.kind === kind;

  return (
    <div className="key-explorer">
      <div className="key-layout">
        <CircleOfFifths selected={selection} onSelect={onSelect} />
        <section className="key-info" aria-label="Key information">
          <h2 className="key-name">{key.name}</h2>
          {key.alternateName && (
            <p className="key-also">
              También se escribe {key.alternateName} {modeName(selection.mode)}
            </p>
          )}
          <dl>
            <dt>Signature</dt>
            <dd className="key-signature">{signatureDetail(key.signature)}</dd>
            <dt>Notes</dt>
            <dd className="key-notes">{key.notes.join(' ')}</dd>
            <dt>Relative</dt>
            <dd className="key-relative">{keyLabel(key.relative)}</dd>
            <dt>IV (subdominant)</dt>
            <dd className="key-subdominant">{keyLabel(key.subdominant)}</dd>
            <dt>V (dominant)</dt>
            <dd className="key-dominant">{keyLabel(key.dominant)}</dd>
          </dl>
        </section>
      </div>

      <Fretboard fretCount={fretCount} highlights={highlights} />

      <section className="key-harmony" aria-label="Harmony of the key">
        <h3>Degrees</h3>
        <table className="degree-table">
          <thead>
            <tr>
              <th scope="col">Degree</th>
              <th scope="col">Note</th>
              <th scope="col">Interval</th>
              <th scope="col">Function</th>
              <th scope="col">Triad</th>
              <th scope="col">Seventh</th>
            </tr>
          </thead>
          <tbody>
            {degrees.map((d) => (
              <tr key={d.degree} className={active?.degree === d.degree ? 'active' : undefined}>
                <th scope="row">
                  <button
                    type="button"
                    aria-pressed={active?.degree === d.degree && active.chord === null}
                    aria-label={`Degree ${d.numeral}`}
                    onClick={() => choose(d.degree, null)}
                  >
                    {d.numeral}
                  </button>
                </th>
                <td className="degree-note">{d.note}</td>
                <td className="degree-interval">{d.interval}</td>
                <td className="degree-function">{d.function}</td>
                <td>
                  <button
                    type="button"
                    aria-pressed={isChosen(d.degree, 'triad')}
                    aria-label={`${d.numeral} triad ${d.triad.name}`}
                    onClick={() => choose(d.degree, { kind: 'triad' })}
                  >
                    {d.triad.name}
                  </button>
                </td>
                <td>
                  <button
                    type="button"
                    aria-pressed={isChosen(d.degree, 'seventh')}
                    aria-label={`${d.numeral} seventh ${d.seventh.name}`}
                    onClick={() => choose(d.degree, { kind: 'seventh' })}
                  >
                    {d.seventh.name}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {activeDegree && (
          <div className="degree-ideas">
            <h3>Ideas on {activeDegree.numeral}</h3>
            <ul>
              {activeDegree.ideas.map((idea) => (
                <li key={idea.id} className="idea">
                  <button
                    type="button"
                    aria-pressed={active?.chord?.kind === 'idea' && active.chord.id === idea.id}
                    onClick={() => choose(activeDegree.degree, { kind: 'idea', id: idea.id })}
                  >
                    <span className="idea-label">{idea.label}</span>{' '}
                    <span className="idea-name">{idea.name}</span>
                  </button>
                  <p className="idea-why">{idea.why}</p>
                  <p className="idea-tends">Tends to: {idea.tendsTo ?? 'stable, stays home'}</p>
                </li>
              ))}
            </ul>
          </div>
        )}

        {chord && (
          <section className="chord-detail" aria-label="Chord detail">
            <p className="detail-name">{chord.name}</p>
            <ToneList name={chord.name} tones={chord.tones} />
            <button
              type="button"
              onClick={() => active && choose(active.degree, null)}
            >
              Back to the key
            </button>
          </section>
        )}
      </section>

      <section className="key-explain" aria-label="What are IV and V for?">
        <h3>What are IV and V for?</h3>
        <p className="explain-dominant">
          <strong>Dominant (V).</strong> {explanation.dominant}
        </p>
        <p className="explain-subdominant">
          <strong>Subdominant (IV).</strong> {explanation.subdominant}
        </p>
        <p className="explain-neighbours">
          <strong>Why the neighbours are close.</strong> {explanation.neighbours}
        </p>
        {explanation.minorAddition && <p className="explain-minor">{explanation.minorAddition}</p>}
      </section>
    </div>
  );
}
