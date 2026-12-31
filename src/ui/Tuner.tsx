import { useEffect, useRef, useState } from 'react';
import { detectPitch } from '../core/pitch';
import { EMPTY_TUNER, nextTuner, STRING_HZ, TUNED_CENTS, type TunerState } from '../core/tuner';
import { Button } from './Button';
import {
  MicrophoneError,
  openMicrophone as openRealMicrophone,
  type AudioInput,
  type Microphone,
  type OpenMicrophone,
} from './microphone';
import { PracticeHeader } from './PracticeHeader';
import { createTonePlayer, type TonePlayer } from './tonePlayer';
import {
  centsText,
  INPUT_GONE_TEXT,
  PROBLEM_TEXT,
  readingText,
  stringNote,
  stringNumber,
  tunedCountText,
  verdictDetail,
  verdictTitle,
} from './tunerText';

const READ_EVERY_MS = 50;
/** After a reference tone stops, its echo can still reach the microphone. */
const TONE_TAIL_MS = 250;
const SCALE_CENTS = 50;
const PAUSED_TEXT = 'La lectura está en pausa mientras suena el tono.';
const DEGREES_PER_CENT = 1.2;

const CENTER = { x: 240, y: 230 };
const point = (cents: number, radius: number): string => {
  const angle = (cents * DEGREES_PER_CENT * Math.PI) / 180;
  return `${(CENTER.x + radius * Math.sin(angle)).toFixed(1)} ${(CENTER.y - radius * Math.cos(angle)).toFixed(1)}`;
};
const arc = (from: number, to: number) => `M${point(from, 200)}A200 200 0 0 1 ${point(to, 200)}`;
const TICKS = Array.from({ length: 11 }, (_, i) => (i - 5) * 10)
  .map((cents) => `M${point(cents, 178)}L${point(cents, 190)}`)
  .join('');

type Status =
  | { readonly kind: 'idle' | 'opening' | 'listening' }
  | { readonly kind: 'problem'; readonly text: string };

const ACTION_NAMES = {
  idle: 'Activar micrófono',
  opening: 'Esperando el permiso…',
  problem: 'Intentar de nuevo',
};

interface Props {
  /** The chosen input, or `null` for the default one. */
  input: AudioInput | null;
  onInputChange: (input: AudioInput | null) => void;
  openMicrophone?: OpenMicrophone;
  createPlayer?: () => TonePlayer | null;
}

/** Listens to one open string at a time and says how to tune it; also plays a reference tone per string. */
export function Tuner({
  input,
  onInputChange,
  openMicrophone = openRealMicrophone,
  createPlayer = createTonePlayer,
}: Props): React.JSX.Element {
  const [status, setStatus] = useState<Status>({ kind: 'idle' });
  const [reading, setReading] = useState<TunerState>(EMPTY_TUNER);
  const [inputs, setInputs] = useState<readonly AudioInput[]>([]);
  const [toneString, setToneString] = useState<number | null>(null);
  const [canPlay, setCanPlay] = useState(true);

  const microphoneRef = useRef<Microphone | null>(null);
  /** Raised by every start and stop, so an answer that arrives late is recognised and discarded. */
  const attemptRef = useRef(0);
  const playerRef = useRef<TonePlayer | null>(null);
  const toneRef = useRef({ playing: false, endedAt: -Infinity });
  const rootRef = useRef<HTMLElement>(null);
  const moveFocusRef = useRef(false);

  const release = () => {
    attemptRef.current += 1;
    microphoneRef.current?.close();
    microphoneRef.current = null;
    // The marks stay; only the current reading goes.
    setReading((last) => ({ ...EMPTY_TUNER, tuned: last.tuned }));
  };

  const start = async (chosen: AudioInput | null) => {
    release();
    const attempt = attemptRef.current;
    const isCurrent = () => attempt === attemptRef.current;
    const fail = (text: string) => {
      // "Detener" is about to disappear: whoever is on it moves to the button that takes its place.
      if (document.activeElement?.matches('.tuner-stop')) moveFocusRef.current = true;
      release();
      setStatus({ kind: 'problem', text });
    };

    setStatus({ kind: 'opening' });
    try {
      const microphone = await openMicrophone(chosen?.id ?? null, () => {
        if (isCurrent()) fail(PROBLEM_TEXT.disconnected);
      });
      if (!isCurrent()) {
        microphone.close();
        return;
      }
      microphoneRef.current = microphone;
      setStatus({ kind: 'listening' });
      const found = await microphone.inputs().catch(() => []);
      if (isCurrent()) setInputs(found);
    } catch (error) {
      if (!isCurrent()) return;
      const problem = error instanceof MicrophoneError ? error.problem : 'unavailable';
      const gone = problem === 'missing' && chosen !== null;
      if (gone) onInputChange(null);
      fail(gone ? INPUT_GONE_TEXT : PROBLEM_TEXT[problem]);
    }
  };

  const stop = () => {
    release();
    setStatus({ kind: 'idle' });
  };

  useEffect(() => {
    playerRef.current = createPlayer();
    setCanPlay(playerRef.current !== null);
    return () => {
      attemptRef.current += 1;
      microphoneRef.current?.close();
      microphoneRef.current = null;
      playerRef.current?.dispose();
      playerRef.current = null;
    };
    // Runs on mount and unmount only.
  }, []);

  useEffect(() => {
    if (status.kind !== 'listening') return;
    const id = setInterval(() => {
      const microphone = microphoneRef.current;
      if (!microphone) return;
      const now = performance.now();
      const tone = toneRef.current;
      const deaf = tone.playing || now - tone.endedAt < TONE_TAIL_MS;
      const pitch = deaf ? null : detectPitch(microphone.read(), microphone.sampleRate);
      setReading((last) => nextTuner(last, pitch?.hz ?? null, now));
    }, READ_EVERY_MS);
    return () => clearInterval(id);
  }, [status.kind]);

  // The pressed button is replaced by another one: keep a keyboard user on it instead of losing the focus.
  useEffect(() => {
    if (!moveFocusRef.current || status.kind === 'opening') return;
    moveFocusRef.current = false;
    // Someone who already moved on to another control stays there.
    if (document.activeElement !== document.body) return;
    rootRef.current?.querySelector<HTMLElement>('[data-tuner-action]')?.focus();
  }, [status.kind]);

  const act = (action: () => void) => (event: React.MouseEvent<HTMLButtonElement>) => {
    if (status.kind === 'opening') return;
    moveFocusRef.current = event.currentTarget === document.activeElement;
    action();
  };

  const toggleTone = (string: number) => {
    if (toneString === string) {
      playerRef.current?.stop();
      toneRef.current = { playing: false, endedAt: performance.now() };
      setToneString(null);
    } else {
      playerRef.current?.play(STRING_HZ[string]!);
      toneRef.current = { playing: true, endedAt: -Infinity };
      setToneString(string);
    }
  };

  const changeInput = (id: string) => {
    const chosen = options.find((option) => option.id === id) ?? null;
    onInputChange(chosen);
    if (status.kind === 'listening' || status.kind === 'opening') void start(chosen);
  };

  // The names are known only while listening, so the chosen input is always offered.
  const options = input && !inputs.some((option) => option.id === input.id) ? [...inputs, input] : inputs;
  const { string, cents, verdict } = reading;
  const listening = status.kind === 'listening';

  return (
    <section className="tuner" aria-label="Afinador de guitarra" ref={rootRef}>
      <div className="tuner-top">
        <PracticeHeader title="Afinador" />
        <div className="tuner-input">
          <label htmlFor="tuner-input">Entrada</label>
          <select id="tuner-input" value={input?.id ?? ''} onChange={(event) => changeInput(event.target.value)}>
            <option value="">Predeterminada</option>
            {options.map((option) => (
              <option key={option.id} value={option.id}>
                {option.name}
              </option>
            ))}
          </select>
          {listening && (
            <Button className="tuner-stop" data-tuner-action aria-label="Detener micrófono" onClick={act(stop)}>
              Detener
            </Button>
          )}
        </div>
      </div>

      <div className="tuner-panel">
        {!listening && (
          <div className="tuner-message">
            {status.kind === 'problem' ? (
              <div role="alert">
                <h3 className="tuner-problem">No se pudo usar el micrófono</h3>
                <p>{status.text}</p>
              </div>
            ) : (
              <div>
                <h3>Toca una cuerda al aire</h3>
                <p>La app detecta qué cuerda es y te dice si debes apretar o aflojar la clavija.</p>
              </div>
            )}
            {/* One button for every state, so it keeps the focus when its name changes. */}
            <Button
              variant="primary"
              data-tuner-action
              aria-disabled={status.kind === 'opening'}
              onClick={act(() => void start(input))}
            >
              {ACTION_NAMES[status.kind]}
            </Button>
            {status.kind !== 'problem' && (
              <p className="tuner-small">El audio se analiza en tu computadora. No se graba ni se envía.</p>
            )}
            {status.kind === 'problem' && canPlay && (
              <p className="tuner-small">Mientras tanto, puedes afinar de oído con los tonos de abajo.</p>
            )}
          </div>
        )}

        {listening && string === null && (
          <div className="tuner-message">
            <h3>Toca una cuerda al aire</h3>
            <p>{toneString === null ? 'Escuchando…' : PAUSED_TEXT}</p>
          </div>
        )}

        {listening && string !== null && cents !== null && verdict !== null && (
          <div className={`tuner-reading is-${verdict}${reading.sounding ? '' : ' is-silent'}`}>
            <svg className="tuner-gauge" viewBox="0 0 480 222" role="img" aria-label={`Nota ${stringNote(string)}, ${centsText(cents)}`}>
              <path className="tuner-arc" d={arc(-SCALE_CENTS, SCALE_CENTS)} />
              <path className="tuner-target" d={arc(-TUNED_CENTS, TUNED_CENTS)} />
              <path className="tuner-ticks" d={TICKS} />
              <text className="tuner-scale" x="240" y="16">0</text>
              <text className="tuner-scale" x="52" y="156">-50</text>
              <text className="tuner-scale" x="428" y="156">+50</text>
              <path
                className="tuner-needle"
                d="M240 26L248 84L232 84Z"
                style={{
                  transform: `rotate(${Math.max(-SCALE_CENTS, Math.min(SCALE_CENTS, cents)) * DEGREES_PER_CENT}deg)`,
                }}
              />
              <text className="tuner-note" x="240" y="206">{stringNote(string)}</text>
            </svg>
            <p className="tuner-hz">{toneString === null ? readingText(string, cents) : PAUSED_TEXT}</p>
            <p className="tuner-verdict">
              <strong>{verdictTitle(verdict)}</strong> <span>{verdictDetail(verdict, cents)}</span>
            </p>
          </div>
        )}
        <p className="visually-hidden" aria-live="polite">
          {listening && string !== null && verdict !== null ? `Cuerda ${stringNumber(string)}: ${verdictTitle(verdict)}` : ''}
        </p>
      </div>

      <div className="tuner-summary">
        <span>Afinación estándar, A = 440 Hz</span>
        <span>{tunedCountText(reading.tuned)}</span>
      </div>
      <ul className="tuner-strings">
        {STRING_HZ.map((_, index) => {
          const number = stringNumber(index);
          const tuned = reading.tuned[index] === true;
          const sounding = listening && reading.sounding && string === index;
          const playing = toneString === index;
          return (
            <li
              key={number}
              aria-label={`Cuerda ${number}`}
              className={`tuner-string${tuned ? ' is-tuned' : ''}${sounding ? ' is-sounding' : ''}`}
            >
              <span className="tuner-string-name">Cuerda {number}</span>
              <span className="tuner-string-note">{stringNote(index)}</span>
              <span className={`tuner-wire${index < 3 ? ' wound' : ''}`} aria-hidden="true">
                <span style={{ height: `${5 - index * 0.7}px` }} />
              </span>
              <span className="tuner-string-state">{tuned ? 'Afinada' : sounding ? 'Sonando' : 'Pendiente'}</span>
              <Button
                className="tuner-tone"
                disabled={!canPlay}
                aria-label={`${playing ? 'Detener' : 'Oír'} el tono de la cuerda ${number}`}
                onClick={() => toggleTone(index)}
              >
                {playing ? 'Detener' : 'Oír tono'}
              </Button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
