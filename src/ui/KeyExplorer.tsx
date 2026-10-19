import { useMemo } from 'react';
import { KeyRef, getKey } from '../core/keys';
import { getScale } from '../core/scales';
import { CircleOfFifths, CircleSelection } from './CircleOfFifths';
import { Fretboard } from './Fretboard';
import { DisplayMode, computeHighlights } from './highlights';
import { signatureDetail } from './keyText';

export interface KeyExplorerProps {
  selection: CircleSelection;
  onSelect: (selection: CircleSelection) => void;
  labelMode: DisplayMode;
  fretCount: 12 | 24;
}

const keyLabel = (ref: KeyRef) => `${ref.tonic} ${ref.mode}`;

export function KeyExplorer({ selection, onSelect, labelMode, fretCount }: KeyExplorerProps) {
  const key = getKey(selection.position, selection.mode);
  // A string tonic fixes the spelling (D# minor stays D# minor).
  const highlights = useMemo(
    () =>
      computeHighlights(
        key.tonic,
        getScale(selection.mode === 'major' ? 'major' : 'natural-minor'),
        labelMode,
        fretCount,
      ),
    [key.tonic, selection.mode, labelMode, fretCount],
  );

  return (
    <div className="key-explorer">
      <div className="key-layout">
        <CircleOfFifths selected={selection} onSelect={onSelect} />
        <section className="key-info" aria-label="Key information">
          <h2 className="key-name">{key.name}</h2>
          {key.alternateName && (
            <p className="key-also">
              Also written as {key.alternateName} {selection.mode}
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
    </div>
  );
}
