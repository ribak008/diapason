// @vitest-environment jsdom
import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_TIMER, IntervalTimerSettings, midiToFrequency } from '../core/intervalPractice';
import { NotePlayer } from './audioPlayer';
import { IntervalPractice } from './IntervalPractice';
import { mouseClick } from '../test/mouseClick';

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const fakePlayer = () => {
  const pairs: Array<[number, number]> = [];
  let disposeCalls = 0;
  const player: NotePlayer = {
    playPair: (first, second) => void pairs.push([first, second]),
    stop: () => undefined,
    dispose: () => void disposeCalls++,
  };
  return { player, pairs, disposeCalls: () => disposeCalls };
};

/** Holds the timer settings the way App does, so the controls can be driven. */
function Harness({
  random,
  createPlayer,
  initial = DEFAULT_TIMER,
}: {
  random: () => number;
  createPlayer: () => NotePlayer | null;
  initial?: IntervalTimerSettings;
}) {
  const [timer, setTimer] = useState(initial);
  return <IntervalPractice random={random} createPlayer={createPlayer} timer={timer} onTimerChange={setTimer} />;
}

const renderTab = (random: () => number = () => 0, initial?: IntervalTimerSettings) => {
  const fake = fakePlayer();
  const view = render(<Harness random={random} createPlayer={() => fake.player} initial={initial} />);
  return { ...view, fake };
};

const tick = (seconds: number) => act(() => void vi.advanceTimersByTime(seconds * 1000));

const text = (container: HTMLElement, selector: string) => container.querySelector(selector)?.textContent;

describe('IntervalPractice', () => {
  it('shows the start note and the interval name', () => {
    const { container } = renderTab();
    expect(text(container, '.interval-start')).toBe('Nota de partida: E');
    expect(text(container, '.interval-name')).toBe('Segunda menor');
  });

  it('shows the tab title as a heading', () => {
    const { getByRole } = renderTab();
    expect(getByRole('heading', { name: 'Intervalos' })).toBeTruthy();
  });

  it('Siguiente is the primary action', () => {
    const { getByText } = renderTab();
    expect(getByText('Siguiente').className).toContain('btn-primary');
    expect(getByText('Repetir').className).toContain('btn-secondary');
  });

  it('ArrowRight moves on and Space repeats', () => {
    const { container, fake } = renderTab();
    fireEvent.keyDown(document.body, { key: 'ArrowRight' });
    expect(text(container, '.interval-name')).toBe('Segunda mayor');
    expect(fake.pairs).toHaveLength(2);
    fireEvent.keyDown(document.body, { key: ' ' });
    expect(text(container, '.interval-name')).toBe('Segunda mayor');
    expect(fake.pairs).toHaveLength(3);
    expect(fake.pairs[2]).toEqual(fake.pairs[1]);
  });

  it('after a real click on Siguiente, Space on the focused element still repeats', () => {
    const { container, fake, getByText } = renderTab();
    mouseClick(getByText('Siguiente'));
    expect(text(container, '.interval-name')).toBe('Segunda mayor');
    fireEvent.keyDown(document.activeElement ?? document.body, { key: ' ' });
    expect(text(container, '.interval-name')).toBe('Segunda mayor');
    expect(fake.pairs).toHaveLength(3);
    expect(fake.pairs[2]).toEqual(fake.pairs[1]);
  });

  it('advertises its shortcuts', () => {
    const { getByText } = renderTab();
    expect(getByText('Repetir').getAttribute('aria-keyshortcuts')).toBe('Space');
    expect(getByText('Siguiente').getAttribute('aria-keyshortcuts')).toBe('ArrowRight');
  });

  it('typing in Segundos triggers no shortcut', () => {
    const { container, fake, getByLabelText } = renderTab();
    const field = getByLabelText('Segundos');
    fireEvent.keyDown(field, { key: 'ArrowRight' });
    fireEvent.keyDown(field, { key: ' ' });
    expect(fake.pairs).toHaveLength(1);
    expect(text(container, '.interval-name')).toBe('Segunda menor');
  });

  it('plays the start and the arrival notes on entering', () => {
    const { fake } = renderTab();
    expect(fake.pairs).toEqual([[midiToFrequency(52), midiToFrequency(53)]]);
  });

  it('Repetir plays the same pair again without changing the prompt', () => {
    const { container, fake, getByText } = renderTab();
    fireEvent.click(getByText('Repetir'));
    expect(fake.pairs).toHaveLength(2);
    expect(fake.pairs[1]).toEqual(fake.pairs[0]);
    expect(text(container, '.interval-name')).toBe('Segunda menor');
  });

  it('Siguiente shows a different prompt and plays it', () => {
    const { container, fake, getByText } = renderTab();
    fireEvent.click(getByText('Siguiente'));
    expect(text(container, '.interval-name')).toBe('Segunda mayor');
    expect(fake.pairs[1]).toEqual([midiToFrequency(52), midiToFrequency(54)]);
  });

  it('never shows the same prompt twice in a row', () => {
    const { container, fake, getByText } = renderTab(() => 0);
    let before = `${text(container, '.interval-start')}|${text(container, '.interval-name')}`;
    for (let i = 0; i < 50; i++) {
      fireEvent.click(getByText('Siguiente'));
      const after = `${text(container, '.interval-start')}|${text(container, '.interval-name')}`;
      expect(after).not.toBe(before);
      before = after;
    }
    expect(fake.pairs).toHaveLength(51);
  });

  it('disposes the player when the tab unmounts', () => {
    const { fake, unmount } = renderTab();
    unmount();
    expect(fake.disposeCalls()).toBe(1);
  });

  it('still renders and responds when there is no audio', () => {
    const { container, getByText } = render(<Harness random={() => 0} createPlayer={() => null} />);
    expect(text(container, '.interval-name')).toBe('Segunda menor');
    expect(() => {
      fireEvent.click(getByText('Repetir'));
      fireEvent.click(getByText('Siguiente'));
    }).not.toThrow();
  });

  describe('timer', () => {
    const ON = { enabled: true, seconds: 10 };

    it('is off by default: no countdown and no automatic change', () => {
      vi.useFakeTimers();
      const { container, fake, getByLabelText } = renderTab();
      expect((getByLabelText('Temporizador') as HTMLInputElement).checked).toBe(false);
      expect(container.querySelector('.interval-countdown')).toBeNull();
      tick(120);
      expect(fake.pairs).toHaveLength(1);
      expect(text(container, '.interval-name')).toBe('Segunda menor');
    });

    it('counts down from the moment the interval appears', () => {
      vi.useFakeTimers();
      const { container } = renderTab(() => 0, ON);
      expect(text(container, '.interval-countdown')).toBe('Tiempo: 10 s');
      tick(1);
      expect(text(container, '.interval-countdown')).toBe('Tiempo: 9 s');
    });

    it('moves to the next interval, plays it and restarts the countdown at zero', () => {
      vi.useFakeTimers();
      const { container, fake } = renderTab(() => 0, ON);
      tick(10);
      expect(text(container, '.interval-name')).toBe('Segunda mayor');
      expect(fake.pairs).toHaveLength(2);
      expect(text(container, '.interval-countdown')).toBe('Tiempo: 10 s');
      tick(10);
      expect(text(container, '.interval-name')).toBe('Segunda menor');
      expect(fake.pairs).toHaveLength(3);
    });

    it('Repetir and Siguiente restart the countdown', () => {
      vi.useFakeTimers();
      const { container, getByText } = renderTab(() => 0, ON);
      tick(5);
      fireEvent.click(getByText('Repetir'));
      expect(text(container, '.interval-countdown')).toBe('Tiempo: 10 s');
      tick(5);
      fireEvent.click(getByText('Siguiente'));
      expect(text(container, '.interval-countdown')).toBe('Tiempo: 10 s');
      tick(9);
      expect(text(container, '.interval-name')).toBe('Segunda mayor');
    });

    it('turning the switch on starts the countdown and turning it off stops it', () => {
      vi.useFakeTimers();
      const { container, fake, getByLabelText } = renderTab();
      fireEvent.click(getByLabelText('Temporizador'));
      expect(text(container, '.interval-countdown')).toBe('Tiempo: 10 s');
      tick(4);
      fireEvent.click(getByLabelText('Temporizador'));
      expect(container.querySelector('.interval-countdown')).toBeNull();
      tick(60);
      expect(fake.pairs).toHaveLength(1);
    });

    it('uses the seconds typed in the field and restarts the countdown', () => {
      vi.useFakeTimers();
      const { container, getByLabelText } = renderTab(() => 0, ON);
      tick(3);
      fireEvent.change(getByLabelText('Segundos'), { target: { value: '5' } });
      expect(text(container, '.interval-countdown')).toBe('Tiempo: 5 s');
      tick(5);
      expect(text(container, '.interval-name')).toBe('Segunda mayor');
    });

    it('lets the field be cleared while typing and clamps to 3..60 when leaving it', () => {
      vi.useFakeTimers();
      const { container, getByLabelText } = renderTab(() => 0, ON);
      const field = getByLabelText('Segundos') as HTMLInputElement;
      fireEvent.change(field, { target: { value: '' } });
      expect(field.value).toBe('');
      expect(text(container, '.interval-countdown')).toBe('Tiempo: 10 s');
      fireEvent.change(field, { target: { value: '100' } });
      fireEvent.blur(field);
      expect(field.value).toBe('60');
      expect(text(container, '.interval-countdown')).toBe('Tiempo: 60 s');
      fireEvent.change(field, { target: { value: '1' } });
      fireEvent.blur(field);
      expect(field.value).toBe('3');
      expect(text(container, '.interval-countdown')).toBe('Tiempo: 3 s');
    });

    it('leaves no timer running after the tab unmounts', () => {
      vi.useFakeTimers();
      const { unmount, fake } = renderTab(() => 0, ON);
      unmount();
      expect(vi.getTimerCount()).toBe(0);
      tick(30);
      expect(fake.pairs).toHaveLength(1);
    });

    it('keeps working without audio', () => {
      vi.useFakeTimers();
      const { container } = render(<Harness random={() => 0} createPlayer={() => null} initial={ON} />);
      tick(10);
      expect(text(container, '.interval-name')).toBe('Segunda mayor');
    });
  });
});
