import { useEffect, useRef, useState } from 'react';
import {
  IntervalPrompt,
  arrivalMidi,
  generateIntervalPrompt,
  midiToFrequency,
  startPitchClass,
} from '../core/intervalPractice';
import { preferredNoteName } from '../core/notes';
import { NotePlayer, createWebAudioPlayer } from './audioPlayer';
import { INTERVAL_NAMES } from './intervalText';
import { capitalize } from './practiceText';

interface Props {
  random?: () => number;
  createPlayer?: () => NotePlayer | null;
}

/** Ear and name training: a random start note and ascending interval, played one note after the other. */
export function IntervalPractice({ random = Math.random, createPlayer = createWebAudioPlayer }: Props) {
  const [prompt, setPrompt] = useState<IntervalPrompt>(() => generateIntervalPrompt(random));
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
    // Runs on mount and unmount only: later prompts are played by the buttons.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const next = () => {
    const following = generateIntervalPrompt(random, prompt);
    setPrompt(following);
    play(following);
  };

  return (
    <section className="interval-practice" aria-label="Práctica de intervalos">
      <div className="practice-prompt">
        <p className="interval-start">Nota de partida: {preferredNoteName(startPitchClass(prompt))}</p>
        <p className="interval-name">{capitalize(INTERVAL_NAMES[prompt.semitones] as string)}</p>
      </div>
      <div className="practice-actions">
        <button type="button" onClick={() => play(prompt)}>
          Repetir
        </button>
        <button type="button" onClick={next}>
          Siguiente
        </button>
      </div>
    </section>
  );
}
