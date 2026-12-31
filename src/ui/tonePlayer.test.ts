import { describe, expect, it, vi } from 'vitest';
import { createTonePlayer } from './tonePlayer';

function fakeContext() {
  const oscillators: Array<{ frequency: { value: number }; start: ReturnType<typeof vi.fn>; stop: ReturnType<typeof vi.fn> }> = [];
  const context = {
    state: 'running',
    currentTime: 1,
    destination: {},
    resume: vi.fn(async () => undefined),
    close: vi.fn(async () => undefined),
    createPeriodicWave: vi.fn(() => ({})),
    createOscillator: () => {
      const oscillator = {
        frequency: { value: 0 },
        setPeriodicWave: vi.fn(),
        connect: vi.fn(),
        disconnect: vi.fn(),
        start: vi.fn(),
        stop: vi.fn(),
        onended: null,
      };
      oscillators.push(oscillator);
      return oscillator;
    },
    createGain: () => ({
      gain: {
        value: 0,
        setValueAtTime: vi.fn(),
        linearRampToValueAtTime: vi.fn(),
        cancelScheduledValues: vi.fn(),
      },
      connect: vi.fn(),
      disconnect: vi.fn(),
    }),
  };
  return { context, oscillators, create: () => context as unknown as AudioContext };
}

describe('createTonePlayer', () => {
  it('plays the exact frequency until told to stop', () => {
    const { create, oscillators } = fakeContext();
    const player = createTonePlayer(create)!;
    player.play(82.4069);
    expect(oscillators[0]!.frequency.value).toBe(82.4069);
    expect(oscillators[0]!.start).toHaveBeenCalledTimes(1);
    expect(oscillators[0]!.stop).not.toHaveBeenCalled();
    player.stop();
    player.stop();
    expect(oscillators[0]!.stop).toHaveBeenCalledTimes(1);
  });

  it('replaces the tone that is sounding', () => {
    const { create, oscillators } = fakeContext();
    const player = createTonePlayer(create)!;
    player.play(110);
    player.play(220);
    expect(oscillators).toHaveLength(2);
    expect(oscillators[0]!.stop).toHaveBeenCalledTimes(1);
    expect(oscillators[1]!.stop).not.toHaveBeenCalled();
  });

  it('dispose silences it for good and is safe twice', () => {
    const { create, oscillators, context } = fakeContext();
    const player = createTonePlayer(create)!;
    player.play(110);
    player.dispose();
    player.dispose();
    player.play(220);
    expect(oscillators).toHaveLength(1);
    expect(oscillators[0]!.stop).toHaveBeenCalledTimes(1);
    expect(context.close).toHaveBeenCalledTimes(1);
  });

  it('is null without Web Audio', () => {
    expect(createTonePlayer()).toBeNull();
  });
});
