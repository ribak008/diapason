// @vitest-environment jsdom
import { cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ChordCandidate } from '../core/chords';
import { ChordPanel } from './ChordPanel';

afterEach(cleanup);

const candidate = (name: string, score: number): ChordCandidate => ({
  name,
  root: 0,
  quality: 'maj',
  bass: 0,
  score,
  inversion: 'root',
  tones: [],
});

describe('ChordPanel', () => {
  it('shows an empty state when nothing is detected', () => {
    const { getByText } = render(
      <ChordPanel candidates={[]} canClear={false} onClear={() => {}} />,
    );
    expect(getByText(/No chord detected/)).toBeTruthy();
  });

  it('shows the best candidate large and the others as alternatives', () => {
    const { container, getByText } = render(
      <ChordPanel
        candidates={[candidate('C', 100), candidate('Am7/C', 80)]}
        canClear
        onClear={() => {}}
      />,
    );
    expect(container.querySelector('.chord-best')?.textContent).toBe('C');
    expect(getByText('Am7/C')).toBeTruthy();
    expect(container.querySelectorAll('.chord-alt')).toHaveLength(1);
  });

  it('calls onClear from the clear button and disables it when nothing to clear', () => {
    const onClear = vi.fn();
    const { getByRole, rerender } = render(
      <ChordPanel candidates={[]} canClear onClear={onClear} />,
    );
    fireEvent.click(getByRole('button', { name: 'Clear voicing' }));
    expect(onClear).toHaveBeenCalledTimes(1);
    rerender(<ChordPanel candidates={[]} canClear={false} onClear={onClear} />);
    expect((getByRole('button', { name: 'Clear voicing' }) as HTMLButtonElement).disabled).toBe(true);
  });
});
