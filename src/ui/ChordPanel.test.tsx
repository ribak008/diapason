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
    expect(getByText(/No se detectó ningún acorde/)).toBeTruthy();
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
    fireEvent.click(getByRole('button', { name: 'Borrar digitación' }));
    expect(onClear).toHaveBeenCalledTimes(1);
    rerender(<ChordPanel candidates={[]} canClear={false} onClear={onClear} />);
    expect((getByRole('button', { name: 'Borrar digitación' }) as HTMLButtonElement).disabled).toBe(true);
  });

  it('shows the inversion and the tones of the best candidate', () => {
    const best: ChordCandidate = {
      name: 'Am/C',
      root: 9,
      quality: 'min',
      bass: 0,
      score: 80,
      inversion: 'first',
      tones: [
        { note: 'C', pitchClass: 0, degree: 'b3', interval: 'm3' },
        { note: 'E', pitchClass: 4, degree: '5', interval: 'J5' },
        { note: 'A', pitchClass: 9, degree: '1', interval: 'J1' },
      ],
    };
    const { container, getByText } = render(
      <ChordPanel candidates={[best]} canClear onClear={() => {}} />,
    );
    expect(getByText('Primera inversión')).toBeTruthy();
    const rows = [...container.querySelectorAll('.chord-tone')].map((row) => row.textContent);
    expect(rows).toEqual(['Cb3m3', 'E5J5', 'A1J1']);
  });

  it('asks for more notes when fewer than two different notes sound', () => {
    const { getByText } = render(
      <ChordPanel candidates={[]} soundingCount={1} canClear={false} onClear={() => {}} />,
    );
    expect(getByText('No se detectó ningún acorde. Marca al menos dos notas distintas.')).toBeTruthy();
  });

  it('says the notes do not match when two or more different notes sound', () => {
    const { getByText } = render(
      <ChordPanel candidates={[]} soundingCount={3} canClear onClear={() => {}} />,
    );
    expect(getByText('No se detectó ningún acorde. Estas notas no forman un acorde conocido.')).toBeTruthy();
  });
});
