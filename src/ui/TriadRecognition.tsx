import { useEffect, useMemo, useState } from 'react';
import {
  PRACTICE_INVERSIONS,
  PRACTICE_QUALITIES,
  type PracticeInversion,
  type PracticePrompt,
  type PracticeQuality,
  type PracticeSettings,
  TRIAD_STRING_SETS,
  answerFor,
  generatePrompt,
  triadVoicing,
} from '../core/practice';
import { EMPTY_SCORE, addResult, augmentedTwins, checkGuess, recognitionSounds } from '../core/triadRecognition';
import type { GuessCheck, RecognitionScore } from '../core/triadRecognition';
import { Fretboard } from './Fretboard';
import { type DisplayMode, type HighlightedPosition, computeChordHighlights } from './highlights';
import { toggle } from './PracticePanel';
import { type ChordPlayer, createPluckPlayer } from './pluckPlayer';
import { INVERSION_NAMES, QUALITY_NAMES, capitalize, stringSetLabel } from './practiceText';
import { Button, Pill } from './Button';
import { keepFocus } from './keepFocus';
import { FeedbackBanner } from './FeedbackBanner';
import { PracticeHeader } from './PracticeHeader';
import { usePracticeKeys } from './usePracticeKeys';
import { nextStreak } from '../core/streak';

export type RecognitionMode = 'see' | 'hear' | 'both';

export interface TriadRecognitionProps {
  labelMode: DisplayMode;
  fretCount: 12 | 24;
  mode: RecognitionMode;
  onModeChange: (mode: RecognitionMode) => void;
  settings: PracticeSettings;
  onSettingsChange: (settings: PracticeSettings) => void;
  score: RecognitionScore;
  onScoreChange: (score: RecognitionScore) => void;
  streak: number;
  onStreakChange: (streak: number) => void;
  /** Random source in [0, 1); injectable so tests can fix the prompts. */
  random?: () => number;
  /** Builds the chord player; may return null when there is no audio. */
  createPlayer?: () => ChordPlayer | null;
}

const MODES: readonly { readonly mode: RecognitionMode; readonly label: string }[] = [
  { mode: 'see', label: 'Ver' },
  { mode: 'hear', label: 'Escuchar' },
  { mode: 'both', label: 'Ver y escuchar' },
];

/** Keys that pick the n-th inversion, in display order. */
const INVERSION_KEYS = ['q', 'w', 'e'] as const;

const NO_SOUND_NOTE = 'El sonido no está disponible en este equipo.';

function augmentedNote(root: string): string {
  const [second, third] = augmentedTwins(root);
  return `Las tríadas aumentadas son simétricas: esta misma forma también es ${second} aumentado y ${third} aumentado, por eso cualquier inversión es válida.`;
}

function feedbackLines(prompt: PracticePrompt, check: GuessCheck): string[] {
  const answer = `Es ${prompt.note} ${QUALITY_NAMES[prompt.quality]}, ${INVERSION_NAMES[prompt.inversion]}.`;
  const symmetry = prompt.quality === 'aug' ? [augmentedNote(prompt.note)] : [];
  if (check.correct) return [`¡Correcto! ${answer}`, ...symmetry];
  return [
    check.qualityCorrect ? 'Tipo: correcto.' : 'Tipo: incorrecto.',
    check.inversionCorrect ? 'Inversión: correcta.' : 'Inversión: incorrecta.',
    answer,
    ...symmetry,
  ];
}

/** Recognition practice: a triad is shown, heard or both, and the owner names its type and inversion. */
export function TriadRecognition({
  labelMode,
  fretCount,
  mode,
  onModeChange,
  settings,
  onSettingsChange,
  score,
  onScoreChange,
  streak,
  onStreakChange,
  random = Math.random,
  createPlayer = createPluckPlayer,
}: TriadRecognitionProps) {
  const [prompt, setPrompt] = useState<PracticePrompt>(() => generatePrompt(settings, random));
  /** Bumped every time a round starts, so the sound plays once per round even if the prompt repeats. */
  const [round, setRound] = useState(0);
  const [quality, setQuality] = useState<PracticeQuality | null>(null);
  const [inversion, setInversion] = useState<PracticeInversion | null>(null);
  const [check, setCheck] = useState<GuessCheck | null>(null);
  /** undefined until the player is built on mount; null when there is no audio. */
  const [player, setPlayer] = useState<ChordPlayer | null | undefined>(undefined);

  useEffect(() => {
    const created = createPlayer();
    setPlayer(created);
    if (!created) onModeChange('see');
    return () => {
      created?.stop();
      created?.dispose();
    };
    // Runs on mount and unmount only.
  }, []);

  const voicing = useMemo(() => triadVoicing(prompt) ?? [], [prompt]);
  const hearing = mode !== 'see';

  useEffect(() => {
    if (player && hearing) player.playChords(recognitionSounds(voicing));
    // Plays when a round starts (or when the player becomes available); the mode change always starts a round.
  }, [player, round]);

  const startRound = (nextSettings: PracticeSettings, nextMode: RecognitionMode = mode) => {
    player?.stop();
    onSettingsChange(nextSettings);
    onModeChange(nextMode);
    setPrompt(generatePrompt(nextSettings, random, prompt));
    setRound((r) => r + 1);
    setQuality(null);
    setInversion(null);
    setCheck(null);
  };

  const highlights = useMemo((): HighlightedPosition[] => {
    if (check) {
      const { chord } = answerFor(prompt);
      return computeChordHighlights(chord.tones, labelMode, fretCount).filter((highlight) =>
        voicing.some((p) => p.string === highlight.string && p.fret === highlight.fret),
      );
    }
    if (mode === 'hear') return [];
    // Every dot is neutral: a root-coloured dot would give the inversion away.
    return voicing.map(({ string, fret }) => ({ string, fret, label: '', role: 'other' }));
  }, [check, mode, prompt, voicing, labelMode, fretCount]);

  const submit = () => {
    if (check || !quality || !inversion) return;
    const result = checkGuess(prompt, { quality, inversion });
    setCheck(result);
    onScoreChange(addResult(score, result));
    onStreakChange(nextStreak(streak, result.correct));
  };

  const replay = () => {
    if (hearing && player) player.playChords(recognitionSounds(voicing));
  };

  const toggleQuality = (item: PracticeQuality) =>
    startRound({ ...settings, qualities: toggle(PRACTICE_QUALITIES, settings.qualities, item) });
  const toggleStringSet = (item: number) =>
    startRound({ ...settings, stringSets: toggle(TRIAD_STRING_SETS, settings.stringSets, item) });

  const locked = check !== null;
  const lastChecked = (list: readonly unknown[], item: unknown) => list.length === 1 && list[0] === item;

  const bindings: Record<string, () => void> = {
    enter: submit,
    arrowright: () => {
      if (locked) startRound(settings);
    },
  };
  // Space replays only when there is sound to replay; otherwise it keeps its default behaviour.
  if (hearing && player) bindings[' '] = replay;
  settings.qualities.slice(0, 5).forEach((q, index) => {
    bindings[String(index + 1)] = () => {
      if (!locked) setQuality(q);
    };
  });
  PRACTICE_INVERSIONS.forEach((i, index) => {
    bindings[INVERSION_KEYS[index]!] = () => {
      if (!locked) setInversion(i);
    };
  });
  usePracticeKeys(bindings);

  /** After checking: the right option is marked right and a wrong choice is marked wrong. */
  const rightInversion = check && prompt.quality === 'aug' && check.qualityCorrect ? inversion : prompt.inversion;
  const mark = (isChosen: boolean, isRight: boolean): string | undefined => {
    if (!check) return undefined;
    if (isRight) return 'is-right';
    return isChosen ? 'is-wrong' : undefined;
  };

  return (
    <section className="practice recognition" aria-label="Reconocer tríadas">
      <PracticeHeader
        title="Reconocer tríadas"
        score={{ correct: score.correct, total: score.attempts }}
        streak={streak}
      />
      <div className="practice-settings" role="radiogroup" aria-label="Modo de ejercicio">
        {MODES.map(({ mode: option, label }) => (
          <label key={option} onMouseDown={keepFocus()}>
            <input
              type="radio"
              name="recognition-mode"
              checked={mode === option}
              disabled={option !== 'see' && player === null}
              onChange={() => startRound(settings, option)}
            />
            {label}
          </label>
        ))}
      </div>
      {player === null && <p className="practice-status">{NO_SOUND_NOTE}</p>}

      <div className="practice-prompt">
        <h3 className="practice-title">¿Qué tríada es?</h3>
        {hearing && player && (
          <div className="practice-actions">
            <Button aria-keyshortcuts="Space" onClick={replay}>
              Escuchar de nuevo
            </Button>
          </div>
        )}
      </div>

      <Fretboard fretCount={fretCount} highlights={highlights} />

      <div className="recognition-answer" role="group" aria-label="Tipo">
        {settings.qualities.map((q, index) => (
          <Pill
            key={q}
            pressed={quality === q}
            disabled={locked}
            className={mark(quality === q, prompt.quality === q)}
            aria-keyshortcuts={index < 5 ? String(index + 1) : undefined}
            onClick={() => setQuality(q)}
          >
            {capitalize(QUALITY_NAMES[q])}
          </Pill>
        ))}
      </div>
      <div className="recognition-answer" role="group" aria-label="Inversión">
        {PRACTICE_INVERSIONS.map((i, index) => (
          <Pill
            key={i}
            pressed={inversion === i}
            disabled={locked}
            className={mark(inversion === i, rightInversion === i)}
            aria-keyshortcuts={INVERSION_KEYS[index]?.toUpperCase()}
            onClick={() => setInversion(i)}
          >
            {capitalize(INVERSION_NAMES[i])}
          </Pill>
        ))}
      </div>

      <div className="practice-actions">
        <Button
          variant="primary"
          aria-keyshortcuts="Enter"
          onClick={submit}
          disabled={locked || !quality || !inversion}
        >
          Comprobar
        </Button>
        {locked && (
          <Button aria-keyshortcuts="ArrowRight" onClick={() => startRound(settings)}>
            Siguiente
          </Button>
        )}
        <Button
          variant="ghost"
          onClick={() => {
            onScoreChange(EMPTY_SCORE);
            onStreakChange(0);
            startRound(settings);
          }}
        >
          Reiniciar
        </Button>
      </div>

      {check && (
        <FeedbackBanner tone={check.correct ? 'correct' : 'incorrect'} className="recognition-feedback">
          <div>
            {feedbackLines(prompt, check).map((line) => (
              <p key={line}>{line}</p>
            ))}
          </div>
        </FeedbackBanner>
      )}

      <p className="shortcut-hint">
        Atajos: 1–5 tipo · Q W E inversión · Enter comprueba · → siguiente · Espacio escucha.
      </p>

      <fieldset className="practice-settings">
        <legend>Tipos de acorde</legend>
        {PRACTICE_QUALITIES.map((q) => (
          <label key={q}>
            <input
              type="checkbox"
              checked={settings.qualities.includes(q)}
              disabled={lastChecked(settings.qualities, q)}
              onChange={() => toggleQuality(q)}
            />
            {capitalize(QUALITY_NAMES[q])}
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
              disabled={lastChecked(settings.stringSets, stringSet)}
              onChange={() => toggleStringSet(stringSet)}
            />
            {stringSetLabel(stringSet)}
          </label>
        ))}
      </fieldset>
    </section>
  );
}
