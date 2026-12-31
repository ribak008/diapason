export interface Pitch {
  readonly hz: number;
  /** How periodic the sound is: 1 for a pure repeating wave, near 0 for noise. */
  readonly clarity: number;
}

/** About a third below the lowest string, and above the 50 and 60 Hz hum of the mains. */
export const MIN_HZ = 65;
export const MAX_HZ = 500;
/** Quieter than this counts as silence. */
export const MIN_RMS = 0.002;
export const MIN_CLARITY = 0.9;

/**
 * A lobe this close to the best one wins if it comes earlier: the later ones are multiples
 * of the period. Lower values read an octave up when the second partial dominates.
 */
const PEAK_RATIO = 0.97;

/**
 * The fundamental of a sustained note, or `null` for silence and unclear sounds.
 * McLeod pitch method: it compares the signal with itself shifted by every candidate
 * period, so it does not need a strong fundamental (wound strings often lack one).
 */
export function detectPitch(samples: Float32Array, sampleRate: number): Pitch | null {
  const size = samples.length;
  const maxLag = Math.min(Math.floor(sampleRate / MIN_HZ), Math.floor(size / 2));
  const minLag = Math.floor(sampleRate / MAX_HZ);
  if (maxLag <= minLag) return null;

  let energy = 0;
  for (let i = 0; i < size; i++) energy += samples[i]! ** 2;
  if (Math.sqrt(energy / size) < MIN_RMS) return null;

  // Normalised square difference, from 1 (identical) to -1, for every lag.
  const similarity = new Float32Array(maxLag + 2);
  for (let lag = 0; lag < similarity.length; lag++) {
    let product = 0;
    let power = 0;
    for (let i = 0; i + lag < size; i++) {
      const a = samples[i]!;
      const b = samples[i + lag]!;
      product += a * b;
      power += a * a + b * b;
    }
    similarity[lag] = power > 0 ? (2 * product) / power : 0;
  }

  // The highest point of each positive lobe after the first zero crossing.
  const peaks: number[] = [];
  let lag = 1;
  while (lag <= maxLag && similarity[lag]! > 0) lag++;
  while (lag <= maxLag) {
    while (lag <= maxLag && similarity[lag]! <= 0) lag++;
    let best = lag;
    while (lag <= maxLag && similarity[lag]! > 0) {
      if (similarity[lag]! > similarity[best]!) best = lag;
      lag++;
    }
    if (best >= minLag && best <= maxLag) peaks.push(best);
  }

  const top = peaks.reduce((max, peak) => Math.max(max, similarity[peak]!), 0);
  const chosen = peaks.find((peak) => similarity[peak]! >= PEAK_RATIO * top);
  if (chosen === undefined || similarity[chosen]! < MIN_CLARITY) return null;

  // Parabola through the peak and its neighbours: the real period falls between samples.
  const before = similarity[chosen - 1]!;
  const peak = similarity[chosen]!;
  const after = similarity[chosen + 1]!;
  const curve = before - 2 * peak + after;
  const offset = curve < 0 ? (before - after) / (2 * curve) : 0;
  return { hz: sampleRate / (chosen + offset), clarity: peak };
}
