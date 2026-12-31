export type MicrophoneProblem = 'denied' | 'missing' | 'busy' | 'disconnected' | 'unavailable';

export class MicrophoneError extends Error {
  constructor(readonly problem: MicrophoneProblem) {
    super(`Microphone problem: ${problem}`);
  }
}

export interface AudioInput {
  readonly id: string;
  readonly name: string;
}

/** An open audio input. The tuner talks to this interface, never to the browser API directly. */
export interface Microphone {
  readonly sampleRate: number;
  /** The latest samples. The same array is reused by every call. */
  read(): Float32Array;
  inputs(): Promise<AudioInput[]>;
  close(): void;
}

export type OpenMicrophone = (inputId: string | null, onDisconnect: () => void) => Promise<Microphone>;

const SAMPLE_RATE = 48000;
/** About 85 ms: seven periods of the lowest string. */
const WINDOW_SIZE = 4096;

const PROBLEMS: Readonly<Record<string, MicrophoneProblem>> = {
  NotAllowedError: 'denied',
  NotFoundError: 'missing',
  OverconstrainedError: 'missing',
  NotReadableError: 'busy',
};

/** Windows lists these twice: as an alias here and again under the real device. */
const ALIASES = new Set(['default', 'communications']);

const problemOf = (error: unknown): MicrophoneProblem => {
  // Not `instanceof Error`: OverconstrainedError does not inherit from it in every engine.
  const name = String((error as { name?: unknown } | null)?.name);
  return Object.hasOwn(PROBLEMS, name) ? PROBLEMS[name]! : 'unavailable';
};

/** Opens an input (the default one for `null`); rejects with a `MicrophoneError`. The sound never leaves the page. */
export const openMicrophone: OpenMicrophone = async (inputId, onDisconnect) => {
  let stream: MediaStream | undefined;
  let context: AudioContext | undefined;
  let closed = false;

  const close = () => {
    if (closed) return;
    closed = true;
    stream?.getTracks().forEach((track) => track.stop());
    if (context) void Promise.resolve(context.close()).catch(() => undefined);
  };

  try {
    // Voice processing bends and mutes sustained notes, so all of it is off.
    const audio: MediaTrackConstraints = { echoCancellation: false, noiseSuppression: false, autoGainControl: false };
    if (inputId !== null) audio.deviceId = { exact: inputId };
    stream = await navigator.mediaDevices.getUserMedia({ audio });
    for (const track of stream.getAudioTracks()) {
      track.addEventListener('ended', () => {
        if (!closed) onDisconnect();
      });
    }

    context = new AudioContext({ sampleRate: SAMPLE_RATE });
    if (context.state === 'suspended') void context.resume().catch(() => undefined);
    const source = context.createMediaStreamSource(stream);
    const analyser = context.createAnalyser();
    analyser.fftSize = WINDOW_SIZE;
    source.connect(analyser);
    const samples = new Float32Array(WINDOW_SIZE);

    return {
      sampleRate: context.sampleRate,
      read() {
        // Keeping `source` referenced here also keeps the audio graph alive.
        void source;
        analyser.getFloatTimeDomainData(samples);
        return samples;
      },
      async inputs() {
        const devices = await navigator.mediaDevices.enumerateDevices();
        return devices
          .filter((device) => device.kind === 'audioinput' && !ALIASES.has(device.deviceId))
          .map((device, i) => ({ id: device.deviceId, name: device.label || `Entrada ${i + 1}` }));
      },
      close,
    };
  } catch (error) {
    close();
    throw new MicrophoneError(problemOf(error));
  }
};
