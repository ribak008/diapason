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

/** Random draws that give C major I–IV–V–I on strings 3-2-1, first chord in first inversion. */
export const C_MAJOR_PROMPT_DRAWS: readonly number[] = [0, 0, 0.9, 0.4];

/** Random draws that give Bm – G – D – A on strings 5-4-3 in root position: playable on 24 frets, not on 12. */
export const WIDE_ONLY_PROMPT_DRAWS: readonly number[] = [0.1, 0.55, 0.3, 0];

/** `draws` first, then `rest`; lets a test fix the first prompt and still ask for more. */
export function drawsThen(draws: readonly number[], rest: () => number): () => number {
  let i = 0;
  return () => (i < draws.length ? draws[i++]! : rest());
}

/** The closest chain for C major I–IV–V–I on strings 3-2-1 (frets per string, lowest string first). */
export const CORRECT_MARKS: readonly (readonly number[])[] = [
  [9, 8, 8],
  [10, 10, 8],
  [7, 8, 7],
  [9, 8, 8],
];

/** A ChordPlayer that records what it is asked to do. */
export interface FakePlayer {
  readonly calls: (readonly (readonly number[])[])[];
  stopCalls: number;
  disposeCalls: number;
  playChords(chords: readonly (readonly number[])[]): void;
  stop(): void;
  dispose(): void;
}

export function fakePlayer(): FakePlayer {
  const player: FakePlayer = {
    calls: [],
    stopCalls: 0,
    disposeCalls: 0,
    playChords(chords) {
      player.calls.push(chords);
    },
    stop() {
      player.stopCalls++;
    },
    dispose() {
      player.disposeCalls++;
    },
  };
  return player;
}
