/** Small deterministic generator (linear congruential), so noisy signals are the same on every run. */
export function seeded(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
}

export const gaussian = (random: () => number): number =>
  Math.sqrt(-2 * Math.log(random() + 1e-12)) * Math.cos(2 * Math.PI * random());

export interface SignalOptions {
  sampleRate?: number;
  length?: number;
  /** Signal-to-noise ratio in dB; no noise when absent. */
  snrDb?: number;
  /** Level of the first partial; the others are 1 / k. */
  fundamental?: number;
  /** Exact level of each partial, instead of `fundamental` and 1 / k. */
  partials?: readonly number[];
  /** Peak level of the first partial after scaling. */
  level?: number;
  seed?: number;
}

/** A plucked string: twelve decaying, slightly inharmonic partials. */
export function pluckedSignal(hz: number, options: SignalOptions = {}): Float32Array {
  const { sampleRate = 48000, length = 4096, snrDb, fundamental = 1, level = 0.2, seed = 1, partials } = options;
  const random = seeded(seed);
  const phases = Array.from({ length: 12 }, () => random() * 2 * Math.PI);
  const stiffness = 1e-5;
  const out = new Float32Array(length);
  let power = 0;
  for (let n = 0; n < length; n++) {
    const t = 0.3 + n / sampleRate;
    let value = 0;
    for (let k = 1; k <= 12; k++) {
      const partial = k * hz * Math.sqrt((1 + stiffness * k * k) / (1 + stiffness));
      value += (partials ? (partials[k - 1] ?? 0) : k === 1 ? fundamental : 1 / k) * Math.exp(-0.8 * k * t) * Math.sin(2 * Math.PI * partial * t + phases[k - 1]!);
    }
    out[n] = value * level;
    power += out[n]! ** 2;
  }
  if (snrDb !== undefined) {
    const noise = Math.sqrt(power / length) * 10 ** (-snrDb / 20);
    for (let n = 0; n < length; n++) out[n] = out[n]! + noise * gaussian(random);
  }
  return out;
}
