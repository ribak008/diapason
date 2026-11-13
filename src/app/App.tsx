import { useMemo, useState } from 'react';
import { detectChord, voicingPitches } from '../core/chords';
import { DEFAULT_SETTINGS, PracticeSettings } from '../core/practice';
import { DEFAULT_TIMER, IntervalTimerSettings } from '../core/intervalPractice';
import { pitchClassOf } from '../core/notes';
import { DEFAULT_VOICE_LEADING_SETTINGS, VoiceLeadingSettings } from '../core/progressions';
import { getScale } from '../core/scales';
import { EMPTY_SCORE, RecognitionScore } from '../core/triadRecognition';
import { CircleSelection } from '../ui/CircleOfFifths';
import { ChordPanel } from '../ui/ChordPanel';
import { FretCountControl, LabelModeControl, TheoryControls } from '../ui/Controls';
import { ChordBuilder } from '../ui/ChordBuilder';
import { Fretboard } from '../ui/Fretboard';
import { IntervalPractice } from '../ui/IntervalPractice';
import { computeHighlights, DisplayMode } from '../ui/highlights';
import { KeyExplorer } from '../ui/KeyExplorer';
import { PracticePanel } from '../ui/PracticePanel';
import { TriadExplorer } from '../ui/TriadExplorer';
import { TriadRecognition, RecognitionMode } from '../ui/TriadRecognition';
import { EMPTY_VOICE_LEADING_SCORE, VoiceLeadingPanel, VoiceLeadingScore } from '../ui/VoiceLeadingPanel';
import {
  cycleOpenString,
  EMPTY_VOICING_STATE,
  openMarks,
  toggleFret,
  toVoicing,
  voicingHighlights,
  VoicingState,
} from '../ui/voicingState';

type Tab = 'notes' | 'chords' | 'key' | 'practice' | 'recognition' | 'triads' | 'builder' | 'intervals' | 'voices';

export function App() {
  const [tab, setTab] = useState<Tab>('notes');
  const [fretCount, setFretCount] = useState<12 | 24>(12);
  const [intervalTimer, setIntervalTimer] = useState<IntervalTimerSettings>(DEFAULT_TIMER);
  const [voiceSettings, setVoiceSettings] = useState<VoiceLeadingSettings>(DEFAULT_VOICE_LEADING_SETTINGS);
  const [voiceScore, setVoiceScore] = useState<VoiceLeadingScore>(EMPTY_VOICE_LEADING_SCORE);
  const [recognitionMode, setRecognitionMode] = useState<RecognitionMode>('both');
  const [recognitionSettings, setRecognitionSettings] = useState<PracticeSettings>(DEFAULT_SETTINGS);
  const [recognitionScore, setRecognitionScore] = useState<RecognitionScore>(EMPTY_SCORE);
  const [root, setRoot] = useState(0);
  const [scaleId, setScaleId] = useState('');
  const [mode, setMode] = useState<DisplayMode>('names');
  const [voicing, setVoicing] = useState<VoicingState>(EMPTY_VOICING_STATE);
  const [keySelection, setKeySelection] = useState<CircleSelection>({ position: 0, mode: 'major' });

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
      <h1>Diappason</h1>
      <div role="tablist" aria-label="Modo" className="tabs">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'notes'}
          onClick={() => setTab('notes')}
        >
          Notas y escalas
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'chords'}
          onClick={() => setTab('chords')}
        >
          Detector de acordes
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'key'}
          onClick={() => setTab('key')}
        >
          Explorador de tonalidad
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'practice'}
          onClick={() => setTab('practice')}
        >
          Práctica
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'recognition'}
          onClick={() => setTab('recognition')}
        >
          Reconocer tríadas
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'triads'}
          onClick={() => setTab('triads')}
        >
          Tríadas
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'builder'}
          onClick={() => setTab('builder')}
        >
          Constructor de acordes
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'intervals'}
          onClick={() => setTab('intervals')}
        >
          Intervalos
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'voices'}
          onClick={() => setTab('voices')}
        >
          Conducción de voces
        </button>
      </div>

      {tab !== 'intervals' && (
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
          {(tab === 'key' ||
            tab === 'practice' ||
            tab === 'recognition' ||
            tab === 'triads' ||
            tab === 'builder' ||
            tab === 'voices') && (
            <LabelModeControl mode={mode} onModeChange={setMode} />
          )}
          <FretCountControl fretCount={fretCount} onFretCountChange={changeFretCount} />
        </div>
      )}

      {tab === 'notes' && <Fretboard fretCount={fretCount} highlights={highlights} />}

      {tab === 'key' && (
        <KeyExplorer
          selection={keySelection}
          onSelect={setKeySelection}
          labelMode={mode}
          fretCount={fretCount}
        />
      )}

      {tab === 'practice' && <PracticePanel labelMode={mode} fretCount={fretCount} />}

      {tab === 'recognition' && (
        <TriadRecognition
          labelMode={mode}
          fretCount={fretCount}
          mode={recognitionMode}
          onModeChange={setRecognitionMode}
          settings={recognitionSettings}
          onSettingsChange={setRecognitionSettings}
          score={recognitionScore}
          onScoreChange={setRecognitionScore}
        />
      )}

      {tab === 'triads' && <TriadExplorer labelMode={mode} fretCount={fretCount} />}

      {tab === 'builder' && <ChordBuilder labelMode={mode} fretCount={fretCount} />}

      {tab === 'intervals' && <IntervalPractice timer={intervalTimer} onTimerChange={setIntervalTimer} />}

      {tab === 'voices' && (
        <VoiceLeadingPanel
          labelMode={mode}
          fretCount={fretCount}
          settings={voiceSettings}
          onSettingsChange={setVoiceSettings}
          score={voiceScore}
          onScoreChange={setVoiceScore}
        />
      )}

      {tab === 'chords' && (
        <>
          <p className="hint">
            Haz clic en un traste para fijar una nota por cuerda. Haz clic a la izquierda de la
            cejuela para alternar entre cuerda al aire, silenciada y sin definir.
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
