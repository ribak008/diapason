import { Fragment, useEffect, useState } from 'react';
import { TRIAD_STRING_SETS } from '../core/practice';
import {
  type VoiceLeadingPrompt,
  type VoiceLeadingSettings,
  generateVoiceLeadingPrompt,
  isVoiceLeadingPlayable,
} from '../core/progressions';
import {
  type ChordMarks,
  type ProgressionResult,
  chordFrequencies,
  judgeProgression,
  marksToPositions,
} from '../core/voiceLeading';
import { Fretboard } from './Fretboard';
import type { DisplayMode } from './highlights';
import { toggle } from './PracticePanel';
import { type ChordPlayer, createPluckPlayer } from './pluckPlayer';
import { stringSetLabel } from './practiceText';
import { type BoardView, changeView, markingView } from './voiceLeadingBoard';
import { advanceAfterClick, clickMark, emptyMarks, isComplete } from './voiceLeadingMarks';
import {
  CHANGES_HINT,
  CHECK_PROGRESSION,
  LISTEN_MINE,
  LISTEN_RECOMMENDED,
  REPEAT_PROGRESSION,
  RESULT_CORRECT,
  RESULT_INCORRECT,
  type StepState,
  VOICE_LEADING_REMINDER,
  boardLegend,
  changeLine,
  changeVoiceLines,
  firstChordLine,
  progressionSubtitle,
  progressionTitle,
  stepLabel,
  stringSetLine,
} from './voiceLeadingText';
import { Button, Pill } from './Button';
import { keepFocus } from './keepFocus';
import { FeedbackBanner } from './FeedbackBanner';
import { PracticeHeader } from './PracticeHeader';
import { usePracticeKeys } from './usePracticeKeys';
import { nextStreak } from '../core/streak';

export interface VoiceLeadingScore {
  readonly correct: number;
  readonly total: number;
}

export const EMPTY_VOICE_LEADING_SCORE: VoiceLeadingScore = { correct: 0, total: 0 };

export interface VoiceLeadingPanelProps {
  labelMode: DisplayMode;
  fretCount: 12 | 24;
  settings: VoiceLeadingSettings;
  onSettingsChange: (settings: VoiceLeadingSettings) => void;
  score: VoiceLeadingScore;
  onScoreChange: (score: VoiceLeadingScore) => void;
  streak: number;
  onStreakChange: (streak: number) => void;
  /** Random source in [0, 1); injectable so tests can fix the prompts. */
  random?: () => number;
  /** Builds the chord player; may return null when there is no audio. */
  createPlayer?: () => ChordPlayer | null;
}

const SILENT_SLOT: readonly number[] = [];

/** Practice of smooth voice leading: mark each chord of a progression, then see how far every voice moved. */
export function VoiceLeadingPanel({
  labelMode,
  fretCount,
  settings,
  onSettingsChange,
  score,
  onScoreChange,
  streak,
  onStreakChange,
  random = Math.random,
  createPlayer = createPluckPlayer,
}: VoiceLeadingPanelProps) {
  const [prompt, setPrompt] = useState<VoiceLeadingPrompt>(() =>
    generateVoiceLeadingPrompt(settings, fretCount, random),
  );
  const [marks, setMarks] = useState<readonly ChordMarks[]>(() => emptyMarks(prompt.chords.length));
  const [active, setActive] = useState(0);
  const [result, setResult] = useState<ProgressionResult | null>(null);
  /** Index of the change being shown on the board after the check. */
  const [selected, setSelected] = useState<number | null>(null);
  /** The first check of a prompt counts in the score; later ones do not. */
  const [counted, setCounted] = useState(false);
  const [player, setPlayer] = useState<ChordPlayer | null>(null);

  useEffect(() => {
    const created = createPlayer();
    setPlayer(created);
    return () => {
      created?.stop();
      created?.dispose();
    };
    // Runs on mount and unmount only.
  }, []);

  useEffect(() => {
    // The prompt and the marks are replaced when the board changes size, so the sound of the old ones must stop.
    player?.stop();
    // Keyed on the fret count only: the player is set once and stopping it on mount is a no-op.
  }, [fretCount]);

  const resetAttempt = (next: VoiceLeadingPrompt) => {
    setMarks(emptyMarks(next.chords.length));
    setActive(0);
    setResult(null);
    setSelected(null);
  };

  const [shownFretCount, setShownFretCount] = useState(fretCount);
  if (shownFretCount !== fretCount) {
    setShownFretCount(fretCount);
    let next = prompt;
    if (!isVoiceLeadingPlayable(prompt, fretCount)) {
      next = generateVoiceLeadingPrompt(settings, fretCount, random, prompt);
      setPrompt(next);
      setCounted(false);
    }
    resetAttempt(next);
  }

  const stepState = (index: number): StepState => {
    if (!result) return isComplete(marks[index]!) ? 'complete' : 'open';
    const correct = index === 0 ? result.chords[0] !== undefined : result.changes[index - 1]!.correct;
    return correct ? 'correct' : 'incorrect';
  };

  const onBoardClick = (string: number, fret: number) => {
    const after = clickMark(marks, active, prompt.stringSet, string, fret);
    if (after === marks) return;
    setMarks(after);
    setActive(advanceAfterClick(marks, after, active));
  };

  const onStepClick = (index: number) => {
    setActive(index);
    if (result) setSelected(index > 0 ? index - 1 : null);
  };

  const ownerChords = () => marks.map((m) => chordFrequencies(marksToPositions(m, prompt.stringSet)));
  const chainChords = (judged: ProgressionResult) =>
    judged.recommendedChain.map((shape) => chordFrequencies(shape.positions));

  const checkProgression = () => {
    if (result || !marks.every(isComplete)) return;
    const judged = judgeProgression(prompt, marks, fretCount);
    setResult(judged);
    setSelected(null);
    if (!counted) {
      onScoreChange({ correct: score.correct + (judged.correct ? 1 : 0), total: score.total + 1 });
      onStreakChange(nextStreak(streak, judged.correct));
      setCounted(true);
    }
    const mine = ownerChords();
    player?.playChords(judged.correct ? mine : [...mine, SILENT_SLOT, ...chainChords(judged)]);
  };

  const repeat = () => {
    player?.stop();
    resetAttempt(prompt);
  };

  const next = () => {
    player?.stop();
    const following = generateVoiceLeadingPrompt(settings, fretCount, random, prompt);
    setPrompt(following);
    resetAttempt(following);
    setCounted(false);
  };

  const changeStringSets = (stringSet: number) =>
    onSettingsChange({ ...settings, stringSets: toggle(TRIAD_STRING_SETS, settings.stringSets, stringSet) });

  const shownChange = result && selected !== null ? result.changes[selected] : undefined;
  const view: BoardView = shownChange
    ? changeView(prompt, marks, shownChange, labelMode, result!.chords[shownChange.index] !== undefined)
    : markingView(prompt, marks, active, result ? { mode: labelMode } : null);
  const allComplete = marks.every(isComplete);
  usePracticeKeys({ enter: checkProgression, arrowright: next });

  return (
    <section className="voice-leading" aria-label="Conducción de voces">
      <PracticeHeader
        title="Conducción de voces"
        score={{ correct: score.correct, total: score.total }}
        streak={streak}
      />
      <div className="practice-prompt">
        <p className="practice-title">{progressionTitle(prompt)}</p>
        <p className="practice-body">{progressionSubtitle(prompt)}</p>
        <p className="voice-strings">{stringSetLine(prompt)}</p>
        <p className="voice-reminder">{VOICE_LEADING_REMINDER}</p>
      </div>

      <div className="voice-steps" role="group" aria-label="Acordes">
        {prompt.chords.map((chord, index) => (
          <Fragment key={index}>
            {index > 0 && <span aria-hidden="true"> · </span>}
            <button
              type="button"
              className={`voice-step${index === active ? ' is-active' : ''}${
                result ? (stepState(index) === 'correct' ? ' is-correct' : ' is-incorrect') : ''
              }`}
              aria-current={index === active ? 'step' : undefined}
              onMouseDown={keepFocus()}
              onClick={() => onStepClick(index)}
            >
              {stepLabel(chord.name, stepState(index))}
            </button>
          </Fragment>
        ))}
      </div>

      <Fretboard
        fretCount={fretCount}
        highlights={view.highlights}
        ghosts={view.ghosts}
        shapes={view.shapes}
        onPositionClick={result ? undefined : onBoardClick}
      />

      <div className="practice-actions">
        <Button variant="primary" aria-keyshortcuts="Enter" onClick={checkProgression} disabled={!allComplete || result !== null}>
          {CHECK_PROGRESSION}
        </Button>
        {result && (
          <Button onClick={repeat}>
            {REPEAT_PROGRESSION}
          </Button>
        )}
        <Button aria-keyshortcuts="ArrowRight" onClick={next}>
          Siguiente
        </Button>
        {result && player && (
          <>
            <Button onClick={() => player.playChords(ownerChords())}>
              {LISTEN_MINE}
            </Button>
            <Button onClick={() => player.playChords(chainChords(result))}>
              {LISTEN_RECOMMENDED}
            </Button>
          </>
        )}
      </div>

      {result && (
        <FeedbackBanner tone={result.correct ? 'correct' : 'incorrect'}>
          {result.correct ? RESULT_CORRECT : RESULT_INCORRECT}
        </FeedbackBanner>
      )}

      {shownChange && (
        <p className="voice-legend">
          {boardLegend(
            prompt.chords[shownChange.index]!.name,
            prompt.chords[shownChange.index + 1]!.name,
            !shownChange.correct,
            result!.chords[shownChange.index] === undefined,
          )}
        </p>
      )}

      {result && <p className="voice-hint">{CHANGES_HINT}</p>}
      {result && (
        <ol className="voice-results">
          {result.chords[0] === undefined && <li>{firstChordLine(prompt)}</li>}
          {result.changes.map((change) => (
            <li key={change.index}>
              <Pill
                pressed={selected === change.index}
                className={change.correct ? 'is-correct' : 'is-incorrect'}
                onClick={() => {
                  setSelected(selected === change.index ? null : change.index);
                  setActive(change.index + 1);
                }}
              >
                <span className="result-summary">{changeLine(prompt, change)}</span>
                {changeVoiceLines(prompt, change).map((line) => (
                  <span key={line} className="result-string">
                    {line}
                  </span>
                ))}
              </Pill>
            </li>
          ))}
        </ol>
      )}

      <fieldset className="practice-settings">
        <legend>Grupo de cuerdas</legend>
        {TRIAD_STRING_SETS.map((stringSet) => (
          <label key={stringSet}>
            <input
              type="checkbox"
              checked={settings.stringSets.includes(stringSet)}
              onChange={() => changeStringSets(stringSet)}
            />
            {stringSetLabel(stringSet)}
          </label>
        ))}
      </fieldset>
    </section>
  );
}
