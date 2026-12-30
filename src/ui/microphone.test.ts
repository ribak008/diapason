import { afterEach, describe, expect, it, vi } from 'vitest';
import { MicrophoneError, openMicrophone } from './microphone';

afterEach(() => vi.unstubAllGlobals());

function setup({ failWith, contextFails = false }: { failWith?: string; contextFails?: boolean } = {}) {
  let ended: (() => void) | undefined;
  const track = {
    stop: vi.fn(),
    addEventListener: vi.fn((_: string, listener: () => void) => void (ended = listener)),
  };
  const stream = { getTracks: () => [track], getAudioTracks: () => [track] };
  const getUserMedia = vi.fn(async (_: MediaStreamConstraints) => {
    if (failWith) throw Object.assign(new Error('refused'), { name: failWith });
    return stream;
  });
  const enumerateDevices = vi.fn(async () => [
    { kind: 'audioinput', deviceId: 'default', label: 'Predeterminado - Interfaz' },
    { kind: 'audioinput', deviceId: 'communications', label: 'Comunicaciones - Interfaz' },
    { kind: 'audioinput', deviceId: 'a', label: 'Interfaz' },
    { kind: 'audioinput', deviceId: 'b', label: '' },
    { kind: 'videoinput', deviceId: 'c', label: 'Otra' },
    { kind: 'audiooutput', deviceId: 'd', label: 'Salida' },
  ]);
  vi.stubGlobal('navigator', { mediaDevices: { getUserMedia, enumerateDevices } });

  const analyser = { fftSize: 0, getFloatTimeDomainData: vi.fn((out: Float32Array) => out.fill(0.5)) };
  const connect = vi.fn();
  const context = {
    state: 'suspended',
    sampleRate: 48000,
    resume: vi.fn(async () => undefined),
    close: vi.fn(async () => undefined),
    createMediaStreamSource: vi.fn(() => ({ connect })),
    createAnalyser: vi.fn(() => analyser),
  };
  const options: unknown[] = [];
  vi.stubGlobal(
    'AudioContext',
    class {
      constructor(init: unknown) {
        if (contextFails) throw new Error('no audio');
        options.push(init);
        return context as never;
      }
    },
  );
  return { track, getUserMedia, analyser, connect, context, options, unplug: () => ended?.() };
}

describe('openMicrophone', () => {
  it('asks for the raw sound of the default input', async () => {
    const { getUserMedia } = setup();
    await openMicrophone(null, () => {});
    expect(getUserMedia).toHaveBeenCalledWith({
      audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
    });
  });

  it('asks for exactly the chosen input', async () => {
    const { getUserMedia } = setup();
    await openMicrophone('a', () => {});
    expect(getUserMedia.mock.calls[0]![0]).toMatchObject({ audio: { deviceId: { exact: 'a' } } });
  });

  it('reads 4096 samples at 48 kHz and sends nothing to the speakers', async () => {
    const { analyser, connect, context, options } = setup();
    const microphone = await openMicrophone(null, () => {});
    expect(options).toEqual([{ sampleRate: 48000 }]);
    expect(context.resume).toHaveBeenCalled();
    expect(microphone.sampleRate).toBe(48000);
    expect(analyser.fftSize).toBe(4096);
    expect(microphone.read()).toHaveLength(4096);
    expect(microphone.read()[0]).toBe(0.5);
    expect(connect.mock.calls).toEqual([[analyser]]);
  });

  it.each([
    ['NotAllowedError', 'denied'],
    ['NotFoundError', 'missing'],
    ['OverconstrainedError', 'missing'],
    ['NotReadableError', 'busy'],
    ['TypeError', 'unavailable'],
  ])('reports %s as %s', async (failWith, problem) => {
    setup({ failWith });
    const error = await openMicrophone(null, () => {}).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(MicrophoneError);
    expect((error as MicrophoneError).problem).toBe(problem);
  });

  it('reports an environment without microphones as unavailable', async () => {
    vi.stubGlobal('navigator', {});
    await expect(openMicrophone(null, () => {})).rejects.toMatchObject({ problem: 'unavailable' });
  });

  it('releases the input when Web Audio fails after it opened', async () => {
    const { track } = setup({ contextFails: true });
    await expect(openMicrophone(null, () => {})).rejects.toMatchObject({ problem: 'unavailable' });
    expect(track.stop).toHaveBeenCalledTimes(1);
  });

  it('close releases the input once, even when called twice', async () => {
    const { track, context } = setup();
    const microphone = await openMicrophone(null, () => {});
    microphone.close();
    microphone.close();
    expect(track.stop).toHaveBeenCalledTimes(1);
    expect(context.close).toHaveBeenCalledTimes(1);
  });

  it('reports an unplugged input, but not after closing', async () => {
    const { unplug } = setup();
    const onDisconnect = vi.fn();
    const microphone = await openMicrophone(null, onDisconnect);
    unplug();
    expect(onDisconnect).toHaveBeenCalledTimes(1);
    microphone.close();
    unplug();
    expect(onDisconnect).toHaveBeenCalledTimes(1);
  });

  it('lists each audio input once and numbers the ones without a name', async () => {
    setup();
    const microphone = await openMicrophone(null, () => {});
    expect(await microphone.inputs()).toEqual([
      { id: 'a', name: 'Interfaz' },
      { id: 'b', name: 'Entrada 2' },
    ]);
  });
});
