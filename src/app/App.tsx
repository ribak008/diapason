import { useMemo, useState } from 'react';
import { detectChord, voicingPitches } from '../core/chords';
import { pitchClassOf } from '../core/notes';
import { getScale } from '../core/scales';
import { ChordPanel } from '../ui/ChordPanel';
import { FretCountControl, TheoryControls } from '../ui/Controls';
import { Fretboard } from '../ui/Fretboard';
import { computeHighlights, DisplayMode } from '../ui/highlights';
import {
  cycleOpenString,
  EMPTY_VOICING_STATE,
  openMarks,
  toggleFret,
  toVoicing,
  voicingHighlights,
  VoicingState,
} from '../ui/voicingState';

type Tab = 'notes' | 'chords';

export function App() {
  const [tab, setTab] = useState<Tab>('notes');
  const [fretCount, setFretCount] = useState<12 | 24>(24);
  const [root, setRoot] = useState(0);
  const [scaleId, setScaleId] = useState('');
  const [mode, setMode] = useState<DisplayMode>('names');
  const [voicing, setVoicing] = useState<VoicingState>(EMPTY_VOICING_STATE);

  const highlights = useMemo(
    () => computeHighlights(root, scaleId === '' ? null : getScale(scaleId), mode, fretCount),
    [root, scaleId, mode, fretCount],
  );
  const candidates = useMemo(() => detectChord(toVoicing(voicing)), [voicing]);
  const soundingCount = useMemo(
    () => new Set(voicingPitches(toVoicing(voicing)).map(pitchClassOf)).size,
    [voicing],
  );
  // Open strings are drawn as rings in the open column, so only fretted notes get labeled dots.
  const chordHighlights = useMemo(
    () => {
      const best = candidates[0];
      const labels = new Map(best?.tones.map((t) => [t.pitchClass, t.note] as const));
      return voicingHighlights(voicing, best?.root ?? null, labels).filter((h) => h.fret > 0);
    },
    [voicing, candidates],
  );

  const changeFretCount = (next: 12 | 24) => {
    setFretCount(next);
    // A fret that is no longer on the board must not keep sounding in the detected chord.
    setVoicing((prev) => prev.map((s) => (typeof s === 'number' && s > next ? null : s)));
  };

  const handlePositionClick = (string: number, fret: number) => {
    setVoicing((prev) =>
      fret === 0 ? cycleOpenString(prev, string) : toggleFret(prev, string, fret),
    );
  };

  return (
    <main className="app">
      <h1>Diapason</h1>
      <div role="tablist" aria-label="Mode" className="tabs">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'notes'}
          onClick={() => setTab('notes')}
        >
          Notes &amp; scales
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'chords'}
          onClick={() => setTab('chords')}
        >
          Chord detector
        </button>
      </div>

      <div className="controls">
        {tab === 'notes' && (
          <TheoryControls
            root={root}
            onRootChange={setRoot}
            scaleId={scaleId}
            onScaleChange={setScaleId}
            mode={mode}
            onModeChange={setMode}
          />
        )}
        <FretCountControl fretCount={fretCount} onFretCountChange={changeFretCount} />
      </div>

      {tab === 'notes' ? (
        <Fretboard fretCount={fretCount} highlights={highlights} />
      ) : (
        <>
          <p className="hint">
            Click a fret to set one note per string. Click left of the nut to cycle open,
            muted and unset.
          </p>
          <Fretboard
            fretCount={fretCount}
            highlights={chordHighlights}
            openMarks={openMarks(voicing)}
            onPositionClick={handlePositionClick}
          />
          <ChordPanel
            candidates={candidates}
            soundingCount={soundingCount}
            canClear={voicing.some((s) => s !== null)}
            onClear={() => setVoicing(EMPTY_VOICING_STATE)}
          />
        </>
      )}
    </main>
  );
}
