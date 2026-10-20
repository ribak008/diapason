/** Plays two notes one after the other. The tab talks to this interface, never to Web Audio directly. */
export interface NotePlayer {
  playPair(firstHz: number, secondHz: number): void;
  stop(): void;
  dispose(): void;
}

export const NOTE_SECONDS = 0.8;
export const GAP_SECONDS = 0.15;

const LEAD_SECONDS = 0.05;
const ATTACK_SECONDS = 0.02;
const PEAK_GAIN = 0.3;
const SILENT_GAIN = 0.001;

const defaultContextFactory = (): AudioContext => {
  if (typeof AudioContext === 'undefined') throw new Error('Web Audio is not available');
  return new AudioContext();
};

/** A Web Audio player, or `null` when the environment has no AudioContext (jsdom, very old WebViews). */
export function createWebAudioPlayer(createContext: () => AudioContext = defaultContextFactory): NotePlayer | null {
  let context: AudioContext;
  try {
    context = createContext();
  } catch {
    return null;
  }

  let active: Array<{ oscillator: OscillatorNode; gain: GainNode }> = [];
  let closed = false;

  const schedule = (hz: number, start: number) => {
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = 'triangle';
    oscillator.frequency.value = hz;
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(PEAK_GAIN, start + ATTACK_SECONDS);
    gain.gain.exponentialRampToValueAtTime(SILENT_GAIN, start + NOTE_SECONDS);
    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.start(start);
    oscillator.stop(start + NOTE_SECONDS);
    active.push({ oscillator, gain });
  };

  const stop = () => {
    for (const { oscillator, gain } of active) {
      try {
        oscillator.stop();
      } catch {
        // Already ended: nothing left to silence.
      }
      oscillator.disconnect();
      gain.disconnect();
    }
    active = [];
  };

  return {
    playPair(firstHz, secondHz) {
      if (closed) return;
      stop();
      if (context.state === 'suspended') void Promise.resolve(context.resume()).catch(() => undefined);
      const start = context.currentTime + LEAD_SECONDS;
      schedule(firstHz, start);
      schedule(secondHz, start + NOTE_SECONDS + GAP_SECONDS);
    },
    stop,
    dispose() {
      if (closed) return;
      closed = true;
      stop();
      void Promise.resolve(context.close()).catch(() => undefined);
    },
  };
}
