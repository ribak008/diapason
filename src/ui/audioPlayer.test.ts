import { describe, expect, it } from 'vitest';
import { GAP_SECONDS, NOTE_SECONDS, createWebAudioPlayer } from './audioPlayer';

class FakeOscillator {
  type = '';
  frequency = { value: 0 };
  startedAt: number | undefined;
  stoppedAt: number | undefined;
  stopCalls = 0;
  disconnected = false;
  onended: (() => void) | null = null;
  connect() {}
  disconnect() {
    this.disconnected = true;
  }
  start(when: number) {
    this.startedAt = when;
  }
  stop(when?: number) {
    this.stopCalls++;
    this.stoppedAt = when;
  }
}

class FakeGain {
  calls: Array<[string, number, number]> = [];
  gain = {
    value: 0.3,
    cancelScheduledValues: (time: number) => void this.calls.push(['cancel', 0, time]),
    setValueAtTime: (value: number, time: number) => this.calls.push(['set', value, time]),
    linearRampToValueAtTime: (value: number, time: number) => this.calls.push(['linear', value, time]),
    exponentialRampToValueAtTime: (value: number, time: number) => this.calls.push(['exp', value, time]),
  };
  connect() {}
  disconnect() {}
}

class FakeContext {
  currentTime = 10;
  state = 'running';
  destination = {};
  oscillators: FakeOscillator[] = [];
  gains: FakeGain[] = [];
  resumeCalls = 0;
  closeCalls = 0;
  resumeResult: Promise<void> = Promise.resolve();
  closeResult: Promise<void> = Promise.resolve();
  createOscillator() {
    const o = new FakeOscillator();
    this.oscillators.push(o);
    return o;
  }
  createGain() {
    const g = new FakeGain();
    this.gains.push(g);
    return g;
  }
  resume() {
    this.resumeCalls++;
    return this.resumeResult;
  }
  close() {
    this.closeCalls++;
    return this.closeResult;
  }
}

const setup = () => {
  const context = new FakeContext();
  const player = createWebAudioPlayer(() => context as unknown as AudioContext);
  if (!player) throw new Error('player expected');
  return { context, player };
};

describe('createWebAudioPlayer', () => {
  it('returns null when no AudioContext exists', () => {
    expect(
      createWebAudioPlayer(() => {
        throw new Error('no audio');
      }),
    ).toBeNull();
  });

  it('schedules two triangle oscillators one after the other', () => {
    const { context, player } = setup();
    player.playPair(220, 440);
    const [first, second] = context.oscillators as [FakeOscillator, FakeOscillator];
    expect([first.type, first.frequency.value]).toEqual(['triangle', 220]);
    expect([second.type, second.frequency.value]).toEqual(['triangle', 440]);
    expect(first.startedAt).toBeCloseTo(10.05, 6);
    expect(first.stoppedAt).toBeCloseTo(10.05 + NOTE_SECONDS, 6);
    expect(second.startedAt).toBeCloseTo(10.05 + NOTE_SECONDS + GAP_SECONDS, 6);
    expect(second.stoppedAt).toBeCloseTo(10.05 + 2 * NOTE_SECONDS + GAP_SECONDS, 6);
  });

  it('fades each note in and out so it does not click', () => {
    const { context, player } = setup();
    player.playPair(220, 440);
    const kinds = (context.gains[0] as FakeGain).calls.map(([kind]) => kind);
    expect(kinds).toEqual(['set', 'linear', 'exp']);
    expect((context.gains[0] as FakeGain).calls[0]?.[1]).toBe(0);
  });

  it('fades out and stops the previous pair when a new one starts', () => {
    const { context, player } = setup();
    player.playPair(220, 440);
    player.playPair(330, 660);
    const firstPair = context.oscillators.slice(0, 2);
    // Cut at the current time plus a short fade, instead of the scheduled end of the note.
    expect(firstPair.every((o) => o.stopCalls === 2 && Math.abs((o.stoppedAt ?? 0) - 10.02) < 1e-9)).toBe(true);
    const fade = (context.gains[0] as FakeGain).calls.map(([kind]) => kind);
    expect(fade).toEqual(['set', 'linear', 'exp', 'cancel', 'set', 'linear']);
    expect(context.oscillators).toHaveLength(4);
  });

  it('stop() fades out the active oscillators and disconnects them when they end', () => {
    const { context, player } = setup();
    player.playPair(220, 440);
    player.stop();
    expect(context.oscillators.every((o) => o.stopCalls === 2 && Math.abs((o.stoppedAt ?? 0) - 10.02) < 1e-9)).toBe(true);
    expect(context.oscillators.every((o) => !o.disconnected)).toBe(true);
    context.oscillators.forEach((o) => o.onended?.());
    expect(context.oscillators.every((o) => o.disconnected)).toBe(true);
  });

  it('disconnects a note when it ends by itself', () => {
    const { context, player } = setup();
    player.playPair(220, 440);
    context.oscillators.forEach((o) => o.onended?.());
    expect(context.oscillators.every((o) => o.disconnected)).toBe(true);
  });

  it('resumes a suspended context and survives a rejected resume', async () => {
    const { context, player } = setup();
    context.state = 'suspended';
    context.resumeResult = Promise.reject(new Error('blocked'));
    expect(() => player.playPair(220, 440)).not.toThrow();
    expect(context.resumeCalls).toBe(1);
    await new Promise((resolve) => setTimeout(resolve, 0));
  });

  it('does not resume a running context', () => {
    const { context, player } = setup();
    player.playPair(220, 440);
    expect(context.resumeCalls).toBe(0);
  });

  it('dispose() stops the sound and closes the context once, even when called twice or when close rejects', async () => {
    const { context, player } = setup();
    context.closeResult = Promise.reject(new Error('already closed'));
    player.playPair(220, 440);
    player.dispose();
    player.dispose();
    expect(context.oscillators.every((o) => o.stopCalls === 2 && Math.abs((o.stoppedAt ?? 0) - 10.02) < 1e-9)).toBe(true);
    expect(context.closeCalls).toBe(1);
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
});
