import { pluckSamples } from './karplusStrong';

/** Plays chords one after another. Each inner array is the frequencies sounded together; an empty one is a silent slot. */
export interface ChordPlayer {
  playChords(chords: readonly (readonly number[])[]): void;
  stop(): void;
  dispose(): void;
}

export const CHORD_SECONDS = 1;
export const CHORD_GAP_SECONDS = 0.2;
export const NOTE_GAIN = 0.25;

const LEAD_SECONDS = 0.05;
const CUT_FADE_SECONDS = 0.015;
const CUT_STOP_SECONDS = 0.02;

const defaultContextFactory = (): AudioContext => {
  if (typeof AudioContext === 'undefined') throw new Error('Web Audio is not available');
  return new AudioContext();
};

/** A plucked-string chord player, or `null` when the environment has no AudioContext (jsdom, very old WebViews). */
export function createPluckPlayer(
  createContext: () => AudioContext = defaultContextFactory,
  random: () => number = Math.random,
): ChordPlayer | null {
  let context: AudioContext;
  try {
    context = createContext();
  } catch {
    return null;
  }

  let active: Array<{ source: AudioBufferSourceNode; gain: GainNode }> = [];
  let closed = false;

  const schedule = (hz: number, when: number) => {
    const samples = pluckSamples(hz, context.sampleRate, CHORD_SECONDS, random);
    const buffer = context.createBuffer(1, samples.length, context.sampleRate);
    buffer.getChannelData(0).set(samples);
    const source = context.createBufferSource();
    const gain = context.createGain();
    source.buffer = buffer;
    gain.gain.value = NOTE_GAIN;
    source.connect(gain);
    gain.connect(context.destination);
    source.start(when);
    source.onended = () => {
      source.disconnect();
      gain.disconnect();
    };
    active.push({ source, gain });
  };

  /** Fades the active notes out quickly instead of cutting them, so an interrupted note does not pop. */
  const stop = () => {
    const now = context.currentTime;
    for (const { source, gain } of active) {
      try {
        gain.gain.cancelScheduledValues(now);
        gain.gain.setValueAtTime(gain.gain.value, now);
        gain.gain.linearRampToValueAtTime(0, now + CUT_FADE_SECONDS);
        source.stop(now + CUT_STOP_SECONDS);
      } catch {
        // Already ended: nothing left to silence.
      }
    }
    active = [];
  };

  return {
    playChords(chords) {
      if (closed) return;
      stop();
      if (context.state === 'suspended') void Promise.resolve(context.resume()).catch(() => undefined);
      const t0 = context.currentTime + LEAD_SECONDS;
      chords.forEach((chord, k) => {
        const when = t0 + k * (CHORD_SECONDS + CHORD_GAP_SECONDS);
        for (const hz of chord) schedule(hz, when);
      });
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
