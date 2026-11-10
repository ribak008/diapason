import { describe, expect, it } from 'vitest';
import { lcg } from '../test/voiceLeadingFixtures';
import { CHORD_GAP_SECONDS, CHORD_SECONDS, NOTE_GAIN, createPluckPlayer } from './pluckPlayer';

class FakeBuffer {
  data: Float32Array;
  constructor(readonly length: number) {
    this.data = new Float32Array(length);
  }
  getChannelData() {
    return this.data;
  }
}

class FakeGain {
  calls: Array<[string, number, number]> = [];
  gain = {
    value: 0,
    cancelScheduledValues: (time: number) => void this.calls.push(['cancel', 0, time]),
    setValueAtTime: (value: number, time: number) => this.calls.push(['set', value, time]),
    linearRampToValueAtTime: (value: number, time: number) => this.calls.push(['linear', value, time]),
  };
  disconnected = false;
  connectedTo: unknown;
  connect(target: unknown) {
    this.connectedTo = target;
  }
  disconnect() {
    this.disconnected = true;
  }
}

class FakeSource {
  buffer: FakeBuffer | null = null;
  startedAt: number | undefined;
  stoppedAt: number | undefined;
  stopCalls = 0;
  disconnected = false;
  connectedTo: unknown;
  onended: (() => void) | null = null;
  connect(target: unknown) {
    this.connectedTo = target;
  }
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

class FakeContext {
  currentTime = 10;
  sampleRate = 8000;
  state = 'running';
  destination = {};
  sources: FakeSource[] = [];
  gains: FakeGain[] = [];
  buffers: FakeBuffer[] = [];
  resumeCalls = 0;
  closeCalls = 0;
  resumeResult: Promise<void> = Promise.resolve();
  closeResult: Promise<void> = Promise.resolve();
  createBuffer(_channels: number, length: number) {
    const b = new FakeBuffer(length);
    this.buffers.push(b);
    return b;
  }
  createBufferSource() {
    const s = new FakeSource();
    this.sources.push(s);
    return s;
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
  const player = createPluckPlayer(() => context as unknown as AudioContext, lcg(3));
  if (!player) throw new Error('player expected');
  return { context, player };
};

const starts = (context: FakeContext) => context.sources.map((s) => s.startedAt as number);

describe('createPluckPlayer', () => {
  it('returns null when no AudioContext exists', () => {
    expect(
      createPluckPlayer(() => {
        throw new Error('no');
      }),
    ).toBeNull();
  });

  it('starts the notes of a chord together and each chord one slot after the previous', () => {
    const { context, player } = setup();
    player.playChords([
      [220, 277, 330],
      [247, 311, 370],
    ]);
    const slot = CHORD_SECONDS + CHORD_GAP_SECONDS;
    const expected = [10.05, 10.05, 10.05, 10.05 + slot, 10.05 + slot, 10.05 + slot];
    const actual = starts(context);
    expect(actual).toHaveLength(6);
    actual.forEach((t, i) => expect(t).toBeCloseTo(expected[i]!, 6));
  });

  it('leaves a silent slot for an empty chord', () => {
    const { context, player } = setup();
    player.playChords([[220], [], [330]]);
    const actual = starts(context);
    expect(actual).toHaveLength(2);
    expect(actual[0]).toBeCloseTo(10.05, 6);
    expect(actual[1]).toBeCloseTo(10.05 + 2 * (CHORD_SECONDS + CHORD_GAP_SECONDS), 6);
  });

  it('fills each buffer with plucked samples at the context rate', () => {
    const { context, player } = setup();
    player.playChords([[220, 330]]);
    expect(context.buffers).toHaveLength(2);
    for (const buffer of context.buffers) {
      expect(buffer.length).toBe(8000);
      expect(buffer.data.some((x) => x !== 0)).toBe(true);
      expect(buffer.data.every((x) => Math.abs(x) <= 1)).toBe(true);
    }
    expect(context.sources.every((s, i) => s.buffer === context.buffers[i])).toBe(true);
  });

  it('routes every note through its own gain into the destination', () => {
    const { context, player } = setup();
    player.playChords([[220, 330]]);
    expect(context.gains).toHaveLength(2);
    expect(context.gains.every((g) => g.gain.value === NOTE_GAIN && g.connectedTo === context.destination)).toBe(true);
    expect(context.sources.every((s, i) => s.connectedTo === context.gains[i])).toBe(true);
  });

  it('disconnects a note when it ends by itself', () => {
    const { context, player } = setup();
    player.playChords([[220, 330]]);
    context.sources.forEach((s) => s.onended?.());
    expect(context.sources.every((s) => s.disconnected)).toBe(true);
    expect(context.gains.every((g) => g.disconnected)).toBe(true);
  });

  it('fades out and stops the previous progression when a new one starts', () => {
    const { context, player } = setup();
    player.playChords([[220, 330]]);
    player.playChords([[110]]);
    const first = context.sources.slice(0, 2);
    expect(first.every((s) => s.stopCalls === 1 && Math.abs((s.stoppedAt ?? 0) - 10.02) < 1e-9)).toBe(true);
    for (const gain of context.gains.slice(0, 2)) {
      expect(gain.calls.map(([kind]) => kind)).toEqual(['cancel', 'set', 'linear']);
      expect(gain.calls[2]?.[1]).toBe(0);
      expect(gain.calls[2]?.[2]).toBeCloseTo(10.015, 6);
    }
    expect(context.sources).toHaveLength(3);
  });

  it('stop() fades the active notes once and forgets them', () => {
    const { context, player } = setup();
    player.playChords([[220, 330]]);
    player.stop();
    player.stop();
    expect(context.sources.every((s) => s.stopCalls === 1)).toBe(true);
  });

  it('resumes a suspended context and survives a rejected resume', async () => {
    const { context, player } = setup();
    context.state = 'suspended';
    context.resumeResult = Promise.reject(new Error('blocked'));
    expect(() => player.playChords([[220]])).not.toThrow();
    expect(context.resumeCalls).toBe(1);
    await new Promise((resolve) => setTimeout(resolve, 0));
  });

  it('does not resume a running context', () => {
    const { context, player } = setup();
    player.playChords([[220]]);
    expect(context.resumeCalls).toBe(0);
  });

  it('dispose() stops the sound and closes the context once, even when called twice or when close rejects', async () => {
    const { context, player } = setup();
    context.closeResult = Promise.reject(new Error('already closed'));
    player.playChords([[220, 330]]);
    player.dispose();
    player.dispose();
    expect(context.sources.every((s) => s.stopCalls === 1)).toBe(true);
    expect(context.closeCalls).toBe(1);
    player.playChords([[220]]);
    expect(context.sources).toHaveLength(2);
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
});
