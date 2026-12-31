import { useMemo, useState } from 'react';
import { FretPosition } from '../core/fretboard';
import {
  DEFAULT_SETTINGS,
  OPEN_TRIAD_STRING_SETS,
  PRACTICE_INVERSIONS,
  PRACTICE_QUALITIES,
  PracticePrompt,
  PracticeSettings,
  TRIAD_LAYOUTS,
  TRIAD_STRING_SETS,
  answerFor,
  checkAnswer,
  generatePrompt,
  hasPlayablePrompt,
  triadVoicing,
} from '../core/practice';
import { STANDARD_GUITAR } from '../core/tuning';
import { Fretboard } from './Fretboard';
import { DisplayMode, HighlightedPosition, computeChordHighlights } from './highlights';
import {
  CHECK_CORRECT,
  CHECK_INCORRECT,
  CLICK_INSTRUCTION,
  INVERSION_NAMES,
  LAYOUT_NAMES,
  NO_PROMPT_TEXT,
  QUALITY_NAMES,
  capitalize,
  layoutLine,
  markLegend,
  openStringSetLabel,
  promptBodyParts,
  promptTitleParts,
  stringSetLabel,
} from './practiceText';
import { ToneList } from './ToneList';
import { Button } from './Button';
import { FeedbackBanner } from './FeedbackBanner';
import { PracticeHeader } from './PracticeHeader';
import { usePracticeKeys } from './usePracticeKeys';
import { nextStreak } from '../core/streak';

const STRING_COUNT = STANDARD_GUITAR.strings.length;
/** A triad has three notes: the owner marks at most this many. */
const MARK_COUNT = 3;

type Outcome = 'pending' | 'correct' | 'incorrect';

export interface PracticePanelProps {
  labelMode: DisplayMode;
  fretCount: 12 | 24;
  /** Random source in [0, 1); injectable so tests can fix the prompts. */
  random?: () => number;
}

/** Adds or removes `item` keeping the canonical order; never leaves the list empty. */
export function toggle<T>(all: readonly T[], current: readonly T[], item: T): readonly T[] {
  const next = current.includes(item)
    ? current.filter((x) => x !== item)
    : all.filter((x) => x === item || current.includes(x));
  return next.length === 0 ? current : next;
}

const samePosition = (a: FretPosition, b: FretPosition): boolean => a.string === b.string && a.fret === b.fret;

export function PracticePanel({ labelMode, fretCount, random = Math.random }: PracticePanelProps) {
  const [settings, setSettings] = useState<PracticeSettings>(DEFAULT_SETTINGS);
  const [prompt, setPrompt] = useState<PracticePrompt>(() => generatePrompt(DEFAULT_SETTINGS, random));
  /** Whether both layouts were on when the prompt was drawn: it then says which one it is. */
  const [mixed, setMixed] = useState(DEFAULT_SETTINGS.layouts.length > 1);
  const [revealed, setRevealed] = useState(false);
  const [marked, setMarked] = useState<readonly FretPosition[]>([]);
  const [outcome, setOutcome] = useState<Outcome>('pending');
  /** The first check (or the reveal) of a prompt counts in the score; later ones do not. */
  const [counted, setCounted] = useState(false);
  const [score, setScore] = useState({ correct: 0, total: 0 });
  const [streak, setStreak] = useState(0);

  const canContinue = useMemo(() => hasPlayablePrompt(settings), [settings]);
  const answer = useMemo(() => answerFor(prompt), [prompt]);
  const voicing = useMemo(() => triadVoicing(prompt), [prompt]);
  // Notes beyond the visible frets (the board shrank from 24 to 12) are neither drawn nor checked.
  const marks = useMemo(() => marked.filter((position) => position.fret <= fretCount), [marked, fretCount]);
  // When the board shrinks and hides marked notes, drop them for good and forget the check result:
  // it described notes that are no longer on screen. The score is untouched (`counted` stays set).
  const [shownFretCount, setShownFretCount] = useState(fretCount);
  if (shownFretCount !== fretCount) {
    setShownFretCount(fretCount);
    if (marks.length !== marked.length) {
      setMarked(marks);
      setOutcome('pending');
    }
  }
  const locked = revealed || outcome === 'correct';

  const highlights = useMemo((): HighlightedPosition[] => {
    if (!revealed) {
      return marks.map(({ string, fret }) => ({ string, fret, label: '', role: 'other' }));
    }
    const triad = voicing ?? [];
    return computeChordHighlights(answer.chord.tones, labelMode, fretCount).map((highlight) =>
      triad.some((p) => p.string === highlight.string && p.fret === highlight.fret)
        ? { ...highlight, marked: true }
        : highlight,
    );
  }, [revealed, marks, answer, voicing, labelMode, fretCount]);

  const statusText =
    outcome === 'correct'
      ? CHECK_CORRECT
      : revealed
        ? ''
        : outcome === 'incorrect'
          ? CHECK_INCORRECT
          : CLICK_INSTRUCTION;

  const count = (correct: boolean) => {
    if (counted) return;
    setScore((s) => ({ correct: s.correct + (correct ? 1 : 0), total: s.total + 1 }));
    setStreak((current) => nextStreak(current, correct));
    setCounted(true);
  };

  const toggleMark = (string: number, fret: number) => {
    const position = { string, fret };
    const isMarked = marks.some((mark) => samePosition(mark, position));
    if (!isMarked && marks.length >= MARK_COUNT) return;
    setMarked(isMarked ? marks.filter((mark) => !samePosition(mark, position)) : [...marks, position]);
    setOutcome('pending');
  };

  const check = () => {
    if (locked || marks.length !== MARK_COUNT) return;
    const { correct } = checkAnswer(prompt, marks, fretCount);
    count(correct);
    setOutcome(correct ? 'correct' : 'incorrect');
  };

  const reveal = () => {
    count(false);
    setRevealed(true);
    setMarked([]);
  };

  const next = () => {
    if (!canContinue) return;
    setPrompt((current) => generatePrompt(settings, random, current));
    setMixed(settings.layouts.length > 1);
    setRevealed(false);
    setMarked([]);
    setOutcome('pending');
    setCounted(false);
  };

  usePracticeKeys({
    enter: check,
    arrowright: next,
  });

  const tone = statusText === CHECK_CORRECT ? 'correct' : statusText === CHECK_INCORRECT ? 'incorrect' : 'neutral';

  const titleParts = promptTitleParts(prompt);
  const bodyParts = promptBodyParts(prompt, answer.bass);
  const layoutText = layoutLine(prompt, mixed);

  return (
    <section className="practice" aria-label="Ejercicio de práctica">
      <PracticeHeader title="Marcar tríadas" score={score} streak={streak} />
      <div className="practice-prompt">
        <p className="practice-title">
          {titleParts.head}
          <span className="hl-note">{titleParts.note}</span>
        </p>
        <p className="practice-body">
          {bodyParts.head}
          <span className="hl-quality">{bodyParts.quality}</span>
          {bodyParts.tail}
        </p>
        {layoutText && <p className="practice-body practice-layout">{layoutText}</p>}
      </div>

      <Fretboard fretCount={fretCount} highlights={highlights} onPositionClick={locked ? undefined : toggleMark} />

      <div className="practice-actions">
        <Button
          variant="primary"
          aria-keyshortcuts="Enter"
          onClick={check}
          disabled={locked || marks.length !== MARK_COUNT}
        >
          Comprobar
        </Button>
        <Button onClick={reveal} disabled={revealed}>
          Mostrar respuesta
        </Button>
        <Button aria-keyshortcuts="ArrowRight" onClick={next} disabled={!canContinue}>
          Siguiente
        </Button>
      </div>
      {!canContinue && (
        <p className="practice-status" aria-live="polite">
          {NO_PROMPT_TEXT}
        </p>
      )}
      <FeedbackBanner tone={tone} className="practice-status">
        {statusText}
      </FeedbackBanner>

      {revealed && (
        <section className="practice-answer" aria-label="Respuesta">
          <h3>Respuesta</h3>
          <p className="answer-name">{answer.chord.name}</p>
          <p className="answer-bass">Nota en el bajo: {answer.bass.note}</p>
          <ToneList name={answer.chord.name} tones={answer.chord.tones} />
          {voicing && (
            <p className="answer-mark">{markLegend(voicing.map((p) => STRING_COUNT - p.string))}</p>
          )}
        </section>
      )}

      <fieldset className="practice-settings">
        <legend>Tipos de acorde</legend>
        {PRACTICE_QUALITIES.map((quality) => (
          <label key={quality}>
            <input
              type="checkbox"
              checked={settings.qualities.includes(quality)}
              onChange={() =>
                setSettings((s) => ({
                  ...s,
                  qualities: toggle(PRACTICE_QUALITIES, s.qualities, quality),
                }))
              }
            />
            {capitalize(QUALITY_NAMES[quality])}
          </label>
        ))}
      </fieldset>
      <fieldset className="practice-settings">
        <legend>Inversiones</legend>
        {PRACTICE_INVERSIONS.map((inversion) => (
          <label key={inversion}>
            <input
              type="checkbox"
              checked={settings.inversions.includes(inversion)}
              onChange={() =>
                setSettings((s) => ({
                  ...s,
                  inversions: toggle(PRACTICE_INVERSIONS, s.inversions, inversion),
                }))
              }
            />
            {capitalize(INVERSION_NAMES[inversion])}
          </label>
        ))}
      </fieldset>
      <fieldset className="practice-settings">
        <legend>Disposición</legend>
        {TRIAD_LAYOUTS.map((layout) => (
          <label key={layout}>
            <input
              type="checkbox"
              checked={settings.layouts.includes(layout)}
              onChange={() =>
                setSettings((s) => ({
                  ...s,
                  layouts: toggle(TRIAD_LAYOUTS, s.layouts, layout),
                }))
              }
            />
            {`${capitalize(LAYOUT_NAMES[layout])}s`}
          </label>
        ))}
      </fieldset>
      {settings.layouts.includes('closed') && (
        <fieldset className="practice-settings">
          <legend>Grupo de cuerdas</legend>
          {TRIAD_STRING_SETS.map((stringSet) => (
            <label key={stringSet}>
              <input
                type="checkbox"
                checked={settings.stringSets.includes(stringSet)}
                onChange={() =>
                  setSettings((s) => ({
                    ...s,
                    stringSets: toggle(TRIAD_STRING_SETS, s.stringSets, stringSet),
                  }))
                }
              />
              {stringSetLabel(stringSet)}
            </label>
          ))}
        </fieldset>
      )}
      {settings.layouts.includes('open') && (
        <fieldset className="practice-settings">
          <legend>Grupo de cuerdas (abiertas)</legend>
          {OPEN_TRIAD_STRING_SETS.map((strings) => (
            <label key={strings.join()}>
              <input
                type="checkbox"
                checked={settings.openStringSets.includes(strings)}
                onChange={() =>
                  setSettings((s) => ({
                    ...s,
                    openStringSets: toggle(OPEN_TRIAD_STRING_SETS, s.openStringSets, strings),
                  }))
                }
              />
              {openStringSetLabel(strings)}
            </label>
          ))}
        </fieldset>
      )}
    </section>
  );
}
