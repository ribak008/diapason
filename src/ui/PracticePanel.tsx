import { useMemo, useState } from 'react';
import {
  DEFAULT_SETTINGS,
  PRACTICE_INVERSIONS,
  PRACTICE_QUALITIES,
  PracticePrompt,
  PracticeSettings,
  TRIAD_STRING_SETS,
  answerFor,
  generatePrompt,
  triadVoicing,
} from '../core/practice';
import { STANDARD_GUITAR } from '../core/tuning';
import { Fretboard } from './Fretboard';
import { DisplayMode, computeChordHighlights } from './highlights';
import {
  INVERSION_NAMES,
  QUALITY_NAMES,
  capitalize,
  markLegend,
  promptBody,
  promptTitle,
  stringSetLabel,
} from './practiceText';
import { ToneList } from './ToneList';

const STRING_COUNT = STANDARD_GUITAR.strings.length;

export interface PracticePanelProps {
  labelMode: DisplayMode;
  fretCount: 12 | 24;
  /** Random source in [0, 1); injectable so tests can fix the prompts. */
  random?: () => number;
}

/** Adds or removes `item` keeping the canonical order; never leaves the list empty. */
function toggle<T>(all: readonly T[], current: readonly T[], item: T): readonly T[] {
  const next = current.includes(item)
    ? current.filter((x) => x !== item)
    : all.filter((x) => x === item || current.includes(x));
  return next.length === 0 ? current : next;
}

export function PracticePanel({ labelMode, fretCount, random = Math.random }: PracticePanelProps) {
  const [settings, setSettings] = useState<PracticeSettings>(DEFAULT_SETTINGS);
  const [prompt, setPrompt] = useState<PracticePrompt>(() => generatePrompt(DEFAULT_SETTINGS, random));
  const [revealed, setRevealed] = useState(false);
  const [graded, setGraded] = useState(false);
  const [score, setScore] = useState({ correct: 0, total: 0 });

  const answer = useMemo(() => answerFor(prompt), [prompt]);
  const voicing = useMemo(() => triadVoicing(prompt), [prompt]);
  const highlights = useMemo(() => {
    if (!revealed) return [];
    const triad = voicing ?? [];
    return computeChordHighlights(answer.chord.tones, labelMode, fretCount).map((highlight) =>
      triad.some((p) => p.string === highlight.string && p.fret === highlight.fret)
        ? { ...highlight, marked: true }
        : highlight,
    );
  }, [revealed, answer, voicing, labelMode, fretCount]);

  const grade = (correct: boolean) => {
    if (!revealed || graded) return;
    setScore((s) => ({ correct: s.correct + (correct ? 1 : 0), total: s.total + 1 }));
    setGraded(true);
  };

  const next = () => {
    setPrompt((current) => generatePrompt(settings, random, current));
    setRevealed(false);
    setGraded(false);
  };

  return (
    <section className="practice" aria-label="Ejercicio de práctica">
      <div className="practice-prompt">
        <p className="practice-title">{promptTitle(prompt)}</p>
        <p className="practice-body">{promptBody(prompt, answer.bass)}</p>
      </div>

      <div className="practice-actions">
        <button type="button" onClick={() => setRevealed(true)} disabled={revealed}>
          Mostrar respuesta
        </button>
        <button type="button" onClick={() => grade(true)} disabled={!revealed || graded}>
          Acerté
        </button>
        <button type="button" onClick={() => grade(false)} disabled={!revealed || graded}>
          Fallé
        </button>
        <button type="button" onClick={next}>
          Siguiente
        </button>
      </div>
      <p className="practice-score">
        Aciertos: {score.correct} de {score.total}
      </p>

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

      <Fretboard fretCount={fretCount} highlights={highlights} />
    </section>
  );
}
