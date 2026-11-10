export const PLUCK_DECAY = 0.996;
export const PLUCK_FADE_SECONDS = 0.03;

/** Karplus-Strong plucked string: a ring of noise, averaged with its neighbour on every pass so it loses highs as it decays. */
export function pluckSamples(hz: number, sampleRate: number, seconds: number, random: () => number): Float32Array {
  const period = Math.max(2, Math.round(sampleRate / hz));
  const ring = Float32Array.from({ length: period }, () => random() * 2 - 1);
  const out = new Float32Array(Math.round(seconds * sampleRate));
  for (let n = 0; n < out.length; n++) {
    const i = n % period;
    out[n] = ring[i]!;
    ring[i] = PLUCK_DECAY * 0.5 * (ring[i]! + ring[(i + 1) % period]!);
  }
  // Linear ramp to exact silence so the buffer end does not click.
  const fade = Math.min(out.length, Math.round(PLUCK_FADE_SECONDS * sampleRate));
  for (let k = 0; k < fade; k++) {
    const at = out.length - fade + k;
    out[at] = out[at]! * (1 - (k + 1) / fade);
  }
  return out;
}
