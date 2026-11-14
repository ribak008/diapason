import { useEffect, useRef, useState } from 'react';
import {
  IntervalPrompt,
  IntervalTimerSettings,
  TIMER_MAX_SECONDS,
  TIMER_MIN_SECONDS,
  arrivalMidi,
  clampTimerSeconds,
  generateIntervalPrompt,
  midiToFrequency,
  startPitchClass,
} from '../core/intervalPractice';
import { preferredNoteName } from '../core/notes';
import { NotePlayer, createWebAudioPlayer } from './audioPlayer';
import { INTERVAL_NAMES } from './intervalText';
import { capitalize } from './practiceText';
import { Button } from './Button';
import { PracticeHeader } from './PracticeHeader';
import { usePracticeKeys } from './usePracticeKeys';

interface Props {
  random?: () => number;
  createPlayer?: () => NotePlayer | null;
  timer: IntervalTimerSettings;
  onTimerChange: (timer: IntervalTimerSettings) => void;
}

/** Ear and name training: a random start note and ascending interval, played one note after the other. */
export function IntervalPractice({ random = Math.random, createPlayer = createWebAudioPlayer, timer, onTimerChange }: Props) {
  const [prompt, setPrompt] = useState<IntervalPrompt>(() => generateIntervalPrompt(random));
  const [remaining, setRemaining] = useState(timer.seconds);
  const [runId, setRunId] = useState(0);
  const [draft, setDraft] = useState(String(timer.seconds));
  const playerRef = useRef<NotePlayer | null>(null);

  const play = (target: IntervalPrompt) => {
    playerRef.current?.playPair(midiToFrequency(target.startMidi), midiToFrequency(arrivalMidi(target)));
  };

  useEffect(() => {
    playerRef.current = createPlayer();
    play(prompt);
    return () => {
      playerRef.current?.dispose();
      playerRef.current = null;
    };
    // Runs on mount and unmount only: later prompts are played by the buttons and the timer.
  }, []);

  const next = () => {
    const following = generateIntervalPrompt(random, prompt);
    setPrompt(following);
    play(following);
  };

  const repeat = () => {
    play(prompt);
    setRunId((id) => id + 1);
  };

  // The tick always calls the latest `next`, so the closure of the interval never goes stale.
  const nextRef = useRef(next);
  nextRef.current = next;

  // A new prompt, "Repetir", or a change of the settings restarts the countdown.
  useEffect(() => {
    if (!timer.enabled) return;
    let left = timer.seconds;
    setRemaining(left);
    const id = setInterval(() => {
      left -= 1;
      if (left <= 0) nextRef.current();
      else setRemaining(left);
    }, 1000);
    return () => clearInterval(id);
  }, [timer.enabled, timer.seconds, prompt, runId]);

  usePracticeKeys({ arrowright: next, ' ': repeat });

  const changeSeconds = (value: string) => {
    setDraft(value);
    const seconds = Number(value);
    if (value.trim() !== '' && Number.isInteger(seconds) && seconds >= TIMER_MIN_SECONDS && seconds <= TIMER_MAX_SECONDS) {
      onTimerChange({ ...timer, seconds });
    }
  };

  const commitSeconds = () => {
    const seconds = clampTimerSeconds(Number(draft));
    setDraft(String(seconds));
    onTimerChange({ ...timer, seconds });
  };

  return (
    <section className="interval-practice" aria-label="Práctica de intervalos">
      <PracticeHeader title="Intervalos" />
      <div className="practice-prompt">
        <p className="interval-start">Nota de partida: {preferredNoteName(startPitchClass(prompt))}</p>
        <p className="interval-name">{capitalize(INTERVAL_NAMES[prompt.semitones] as string)}</p>
        {timer.enabled && <p className="interval-countdown">Tiempo: {remaining} s</p>}
      </div>
      <div className="practice-actions">
        <Button aria-keyshortcuts="Space" onClick={repeat}>
          Repetir
        </Button>
        <Button variant="primary" aria-keyshortcuts="ArrowRight" onClick={next}>
          Siguiente
        </Button>
      </div>
      <div className="interval-timer">
        <label>
          <input
            type="checkbox"
            checked={timer.enabled}
            onChange={(event) => onTimerChange({ ...timer, enabled: event.target.checked })}
          />{' '}
          Temporizador
        </label>
        <label>
          Segundos{' '}
          <input
            type="number"
            min={TIMER_MIN_SECONDS}
            max={TIMER_MAX_SECONDS}
            value={draft}
            onChange={(event) => changeSeconds(event.target.value)}
            onBlur={commitSeconds}
          />
        </label>
      </div>
    </section>
  );
}
