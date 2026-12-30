/** Plays one steady tone at a time, exactly at the asked frequency. */
export interface TonePlayer {
  play(hz: number): void;
  stop(): void;
  dispose(): void;
}

const LEVEL = 0.25;
const FADE_SECONDS = 0.03;
/** Upper partials let the lowest strings be heard on small speakers, which cannot play 82 Hz. */
const PARTIALS = [0, 1, 0.6, 0.45, 0.3, 0.2, 0.12, 0.08];

const defaultContextFactory = (): AudioContext => {
  if (typeof AudioContext === 'undefined') throw new Error('Web Audio is not available');
  return new AudioContext();
};

/**
 * A reference tone, or `null` when the environment has no AudioContext.
 * It does not reuse the plucked sound: `pluckSamples` rounds its period to whole
 * samples, which puts the highest string several cents off.
 */
export function createTonePlayer(createContext: () => AudioContext = defaultContextFactory): TonePlayer | null {
  let context: AudioContext;
  try {
    context = createContext();
  } catch {
    return null;
  }

  let active: { oscillator: OscillatorNode; gain: GainNode } | null = null;
  let closed = false;

  const stop = () => {
    if (!active) return;
    const { oscillator, gain } = active;
    active = null;
    const now = context.currentTime;
    gain.gain.cancelScheduledValues(now);
    gain.gain.setValueAtTime(gain.gain.value, now);
    gain.gain.linearRampToValueAtTime(0, now + FADE_SECONDS);
    oscillator.stop(now + FADE_SECONDS);
  };

  return {
    play(hz) {
      if (closed) return;
      stop();
      if (context.state === 'suspended') void Promise.resolve(context.resume()).catch(() => undefined);
      const now = context.currentTime;
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.setPeriodicWave(
        context.createPeriodicWave(new Float32Array(PARTIALS.length), Float32Array.from(PARTIALS)),
      );
      oscillator.frequency.value = hz;
      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(LEVEL, now + FADE_SECONDS);
      oscillator.connect(gain);
      gain.connect(context.destination);
      oscillator.onended = () => {
        oscillator.disconnect();
        gain.disconnect();
      };
      oscillator.start(now);
      active = { oscillator, gain };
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
