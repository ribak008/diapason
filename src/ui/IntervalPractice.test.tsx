// @vitest-environment jsdom
import { cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { midiToFrequency } from '../core/intervalPractice';
import { NotePlayer } from './audioPlayer';
import { IntervalPractice } from './IntervalPractice';

afterEach(cleanup);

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

const renderTab = (random: () => number = () => 0) => {
  const fake = fakePlayer();
  const view = render(<IntervalPractice random={random} createPlayer={() => fake.player} />);
  return { ...view, fake };
};

const text = (container: HTMLElement, selector: string) => container.querySelector(selector)?.textContent;

describe('IntervalPractice', () => {
  it('shows the start note and the interval name', () => {
    const { container } = renderTab();
    expect(text(container, '.interval-start')).toBe('Nota de partida: E');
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
    const { container, getByText } = render(<IntervalPractice random={() => 0} createPlayer={() => null} />);
    expect(text(container, '.interval-name')).toBe('Segunda menor');
    expect(() => {
      fireEvent.click(getByText('Repetir'));
      fireEvent.click(getByText('Siguiente'));
    }).not.toThrow();
  });
});
