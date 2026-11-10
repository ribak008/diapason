/** Seeded linear congruential generator returning values in [0, 1); deterministic for a given seed. */
export function lcg(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
}

/** A random source replaying `values` in order; throws when exhausted so over-drawing is caught. */
export function sequence(values: readonly number[]): () => number {
  let i = 0;
  return () => {
    if (i >= values.length) throw new Error('sequence exhausted');
    return values[i++]!;
  };
}
