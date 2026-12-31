// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { STRING_HZ } from '../core/tuner';
import { pluckedSignal } from '../test/pluckedSignal';
import { MicrophoneError, type AudioInput, type MicrophoneProblem, type OpenMicrophone } from './microphone';
import type { TonePlayer } from './tonePlayer';
import { Tuner } from './Tuner';
import { PROBLEM_TEXT } from './tunerText';

beforeEach(() => void vi.useFakeTimers());
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const INPUTS: AudioInput[] = [
  { id: 'a', name: 'Micrófono interno' },
  { id: 'b', name: 'Interfaz' },
];
const SILENCE = new Float32Array(4096);

function fakeMicrophone() {
  let samples: Float32Array = SILENCE;
  let disconnect = () => {};
  const closes: Array<ReturnType<typeof vi.fn>> = [];
  let problem: MicrophoneProblem | null = null;
  let gate: Promise<void> | null = null;
  const open = vi.fn<OpenMicrophone>(async (_, onDisconnect) => {
    if (gate) await gate;
    if (problem) throw new MicrophoneError(problem);
    disconnect = onDisconnect;
    const close = vi.fn();
    closes.push(close);
    return { sampleRate: 48000, read: () => samples, inputs: async () => INPUTS, close };
  });
  return {
    open,
    closes,
    /** Leaves the permission prompt open until the returned function answers it. */
    hold: () => {
      let release = () => {};
      gate = new Promise((resolve) => (release = resolve));
      return () =>
        act(async () => {
          gate = null;
          release();
        });
    },
    failWith: (next: MicrophoneProblem | null) => void (problem = next),
    unplug: () => act(() => disconnect()),
    /** Sounds a string (index 0 = lowest) for a while; `null` is silence. */
    hear: async (string: number | null, cents = 0, ms = 700) => {
      samples = string === null ? SILENCE : pluckedSignal(STRING_HZ[string]! * 2 ** (cents / 1200));
      await act(() => vi.advanceTimersByTimeAsync(ms));
    },
  };
}

const fakePlayer = () => ({ play: vi.fn(), stop: vi.fn(), dispose: vi.fn() }) satisfies TonePlayer;

function setup({ player = fakePlayer() as ReturnType<typeof fakePlayer> | null } = {}) {
  const microphone = fakeMicrophone();
  function Harness() {
    const [input, setInput] = useState<AudioInput | null>(null);
    return <Tuner input={input} onInputChange={setInput} openMicrophone={microphone.open} createPlayer={() => player} />;
  }
  const view = render(<Harness />);
  return { ...view, microphone, player };
}

const button = (name: string | RegExp) => screen.getByRole('button', { name });
const press = (name: string | RegExp) => act(async () => void fireEvent.click(button(name)));
const card = (number: number) => screen.getByRole('listitem', { name: `Cuerda ${number}` });

describe('Tuner', () => {
  it('waits for "Activar micrófono" before opening the microphone', async () => {
    const { microphone, container } = setup();
    await act(() => vi.advanceTimersByTimeAsync(1000));
    expect(microphone.open).not.toHaveBeenCalled();
    expect(container.textContent).toContain('No se graba ni se envía');
    await press('Activar micrófono');
    expect(microphone.open).toHaveBeenCalledTimes(1);
    expect(screen.getByText('Toca una cuerda al aire')).toBeDefined();
  });

  it('says to tighten a flat string and to loosen a sharp one', async () => {
    const { microphone } = setup();
    await press('Activar micrófono');
    await microphone.hear(1, -18);
    expect(screen.getByText('Aprieta la clavija')).toBeDefined();
    expect(screen.getByText('Está grave: -18 cents')).toBeDefined();
    expect(screen.getByText('Cuerda 5 · 108.9 Hz · objetivo 110.0 Hz')).toBeDefined();
    expect(within(card(5)).getByText('Sonando')).toBeDefined();
    await microphone.hear(2, 24);
    expect(screen.getByText('Afloja la clavija')).toBeDefined();
    expect(screen.getByText('Está aguda: +24 cents')).toBeDefined();
  });

  it('marks and counts the strings in tune, and unmarks one that goes out', async () => {
    const { microphone } = setup();
    await press('Activar micrófono');
    expect(screen.getByText('0 de 6 cuerdas afinadas')).toBeDefined();
    await microphone.hear(0);
    await microphone.hear(5, 1);
    expect(screen.getByText('2 de 6 cuerdas afinadas')).toBeDefined();
    expect(within(card(6)).getByText('Afinada')).toBeDefined();
    await microphone.hear(0, -20, 900);
    expect(screen.getByText('1 de 6 cuerdas afinadas')).toBeDefined();
    expect(within(card(6)).getByText('Sonando')).toBeDefined();
  });

  it('rests the needle at the end of the scale but tells the real difference', async () => {
    const { microphone, container } = setup();
    await press('Activar micrófono');
    await microphone.hear(1, -120);
    expect(container.querySelector<SVGElement>('.tuner-needle')!.style.transform).toBe('rotate(-60deg)');
    expect(screen.getByText('Está grave: -120 cents')).toBeDefined();
  });

  it('keeps the last reading, dimmed, when the sound fades', async () => {
    const { microphone, container } = setup();
    await press('Activar micrófono');
    await microphone.hear(1, -18);
    expect(container.querySelector('.tuner-reading.is-silent')).toBeNull();
    await microphone.hear(null);
    expect(container.querySelector('.tuner-reading.is-silent')).not.toBeNull();
    expect(screen.getByText('Está grave: -18 cents')).toBeDefined();
  });

  it('announces words, never the changing cents', async () => {
    const { microphone, container } = setup();
    await press('Activar micrófono');
    await microphone.hear(1, -18);
    const live = container.querySelector('[aria-live]')!;
    expect(live.textContent).toBe('Cuerda 5: Aprieta la clavija');
    await microphone.hear(1, 0);
    expect(live.textContent).toBe('Cuerda 5: Afinada');
    await microphone.hear(2, 20);
    expect(live.textContent).toBe('Cuerda 4: Afloja la clavija');
  });

  it.each(Object.keys(PROBLEM_TEXT) as MicrophoneProblem[])('explains the problem "%s" and can try again', async (problem) => {
    const { microphone } = setup();
    microphone.failWith(problem);
    await press('Activar micrófono');
    expect(screen.getByRole('alert').textContent).toContain(PROBLEM_TEXT[problem]);
    microphone.failWith(null);
    await press('Intentar de nuevo');
    await microphone.hear(1);
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.getAllByText('Afinada').length).toBeGreaterThan(0);
  });

  it('tells when the input is unplugged and releases it', async () => {
    const { microphone } = setup();
    await press('Activar micrófono');
    await microphone.unplug();
    expect(screen.getByRole('alert').textContent).toContain(PROBLEM_TEXT.disconnected);
    expect(microphone.closes[0]).toHaveBeenCalledTimes(1);
  });

  it('"Detener" releases the microphone, clears the reading and keeps the marks', async () => {
    const { microphone } = setup();
    await press('Activar micrófono');
    await microphone.hear(1);
    await press('Detener micrófono');
    expect(microphone.closes[0]).toHaveBeenCalledTimes(1);
    expect(button('Activar micrófono')).toBeDefined();
    expect(screen.getByText('1 de 6 cuerdas afinadas')).toBeDefined();
  });

  it('keeps the keyboard focus on the button that replaces the pressed one', async () => {
    setup();
    button('Activar micrófono').focus();
    await press('Activar micrófono');
    expect(document.activeElement).toBe(button('Detener micrófono'));
    await press('Detener micrófono');
    expect(document.activeElement).toBe(button('Activar micrófono'));
  });

  it('keeps the focus on the action while the permission is asked, and after unplugging', async () => {
    const { microphone } = setup();
    microphone.failWith('busy');
    button('Activar micrófono').focus();
    await press('Activar micrófono');
    expect(document.activeElement).toBe(button('Intentar de nuevo'));
    microphone.failWith(null);
    const answer = microphone.hold();
    await press('Intentar de nuevo');
    expect(document.activeElement).toBe(button('Esperando el permiso…'));
    await answer();
    expect(document.activeElement).toBe(button('Detener micrófono'));
    await microphone.unplug();
    expect(document.activeElement).toBe(button('Intentar de nuevo'));
  });

  it('does not steal the focus from another control when the permission arrives', async () => {
    const { microphone } = setup();
    const answer = microphone.hold();
    button('Activar micrófono').focus();
    await press('Activar micrófono');
    button('Oír el tono de la cuerda 1').focus();
    await answer();
    expect(button('Detener micrófono')).toBeDefined();
    expect(document.activeElement).toBe(button('Oír el tono de la cuerda 1'));
  });

  it('switches to an input chosen while the permission is still being asked', async () => {
    const { microphone, unmount } = setup();
    await press('Activar micrófono');
    await press('Detener micrófono');
    const answer = microphone.hold();
    await press('Activar micrófono');
    await act(async () => void fireEvent.change(screen.getByLabelText('Entrada'), { target: { value: 'b' } }));
    await answer();
    expect(microphone.open.mock.calls.map((call) => call[0])).toEqual([null, null, 'b']);
    expect(microphone.closes[1]).toHaveBeenCalledTimes(1);
    expect(microphone.closes[2]).not.toHaveBeenCalled();
    unmount();
    expect(microphone.closes[2]).toHaveBeenCalledTimes(1);
  });

  it('says that the reading is paused by the tone, before and after a first note', async () => {
    const { microphone } = setup();
    await press('Activar micrófono');
    await press('Oír el tono de la cuerda 6');
    expect(screen.getByText('La lectura está en pausa mientras suena el tono.')).toBeDefined();
    await press('Detener el tono de la cuerda 6');
    await microphone.hear(1);
    expect(screen.queryByText('La lectura está en pausa mientras suena el tono.')).toBeNull();
    await press('Oír el tono de la cuerda 6');
    expect(screen.getByText('La lectura está en pausa mientras suena el tono.')).toBeDefined();
  });

  it('plays the exact tone of a string, one at a time', async () => {
    const { player } = setup();
    await press('Oír el tono de la cuerda 6');
    expect(player!.play).toHaveBeenLastCalledWith(STRING_HZ[0]);
    await press('Oír el tono de la cuerda 1');
    expect(player!.play).toHaveBeenLastCalledWith(STRING_HZ[5]);
    expect(button('Oír el tono de la cuerda 6')).toBeDefined();
    await press('Detener el tono de la cuerda 1');
    expect(player!.stop).toHaveBeenCalled();
    expect(button('Oír el tono de la cuerda 1')).toBeDefined();
  });

  it('does not listen to its own tone, nor to its tail', async () => {
    const { microphone } = setup();
    await press('Activar micrófono');
    await press('Oír el tono de la cuerda 5');
    await microphone.hear(1, 0, 1000);
    expect(screen.getByText('0 de 6 cuerdas afinadas')).toBeDefined();
    expect(screen.queryByText(/^Cuerda 5 ·/)).toBeNull();
    await press('Detener el tono de la cuerda 5');
    await microphone.hear(1, 0, 200);
    expect(screen.queryByText(/^Cuerda 5 ·/)).toBeNull();
    await microphone.hear(1, 0, 300);
    expect(screen.getByText(/^Cuerda 5 ·/)).toBeDefined();
  });

  it('lists the inputs after opening and reopens on the chosen one', async () => {
    const { microphone } = setup();
    const select = screen.getByLabelText<HTMLSelectElement>('Entrada');
    expect([...select.options].map((o) => o.text)).toEqual(['Predeterminada']);
    await press('Activar micrófono');
    expect([...select.options].map((o) => o.text)).toEqual(['Predeterminada', 'Micrófono interno', 'Interfaz']);
    await act(async () => void fireEvent.change(select, { target: { value: 'b' } }));
    expect(microphone.closes[0]).toHaveBeenCalledTimes(1);
    expect(microphone.open.mock.calls.map((call) => call[0])).toEqual([null, 'b']);
    expect(select.value).toBe('b');
  });

  it('goes back to the default input when the chosen one is gone', async () => {
    const { microphone } = setup();
    await press('Activar micrófono');
    microphone.failWith('missing');
    const select = screen.getByLabelText<HTMLSelectElement>('Entrada');
    await act(async () => void fireEvent.change(select, { target: { value: 'b' } }));
    expect(select.value).toBe('');
    expect(screen.getByRole('alert').textContent).toContain('La entrada elegida ya no está disponible');
    microphone.failWith(null);
    await press('Intentar de nuevo');
    expect(microphone.open).toHaveBeenLastCalledWith(null, expect.any(Function));
  });

  it('releases everything on leaving the tab', async () => {
    const { microphone, player, unmount } = setup();
    await press('Activar micrófono');
    unmount();
    expect(microphone.closes[0]).toHaveBeenCalledTimes(1);
    expect(player!.dispose).toHaveBeenCalledTimes(1);
  });

  it('releases a microphone that is granted after leaving the tab', async () => {
    const close = vi.fn();
    let grant: () => void = () => {};
    const open: OpenMicrophone = () =>
      new Promise((resolve) => {
        grant = () => resolve({ sampleRate: 48000, read: () => SILENCE, inputs: async () => [], close });
      });
    const { unmount } = render(
      <Tuner input={null} onInputChange={() => {}} openMicrophone={open} createPlayer={() => null} />,
    );
    await press('Activar micrófono');
    unmount();
    await act(async () => grant());
    expect(close).toHaveBeenCalledTimes(1);
  });

  it('disables the tones without Web Audio', () => {
    setup({ player: null });
    expect((button('Oír el tono de la cuerda 6') as HTMLButtonElement).disabled).toBe(true);
  });
});
