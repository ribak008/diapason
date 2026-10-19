// @vitest-environment jsdom
import { cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CircleOfFifths, CircleSelection } from './CircleOfFifths';

afterEach(cleanup);

const C_MAJOR: CircleSelection = { position: 0, mode: 'major' };

describe('CircleOfFifths', () => {
  it('names the whole circle in Spanish', () => {
    const { getByLabelText } = render(<CircleOfFifths selected={C_MAJOR} onSelect={() => {}} />);
    expect(getByLabelText('Círculo de quintas')).toBeTruthy();
  });

  it('renders 24 key buttons', () => {
    const { container } = render(<CircleOfFifths selected={C_MAJOR} onSelect={() => {}} />);
    expect(container.querySelectorAll('[role="button"]')).toHaveLength(24);
  });

  it('names every key with its signature, and the enharmonic alternative', () => {
    const { getByLabelText } = render(<CircleOfFifths selected={C_MAJOR} onSelect={() => {}} />);
    expect(getByLabelText('C mayor, sin alteraciones')).toBeTruthy();
    expect(getByLabelText('G mayor, 1 sostenido')).toBeTruthy();
    expect(getByLabelText('E menor, 1 sostenido')).toBeTruthy();
    expect(getByLabelText('F mayor, 1 bemol')).toBeTruthy();
    expect(getByLabelText('F# mayor, 6 sostenidos (también Gb mayor)')).toBeTruthy();
    expect(getByLabelText('Db mayor, 5 bemoles (también C# mayor)')).toBeTruthy();
    expect(getByLabelText('Bb menor, 5 bemoles (también A# menor)')).toBeTruthy();
  });

  it('shows both written names at the enharmonic positions', () => {
    const { container } = render(<CircleOfFifths selected={C_MAJOR} onSelect={() => {}} />);
    const texts = [...container.querySelectorAll('text')].map((t) => t.textContent);
    expect(texts).toContain('F#');
    expect(texts).toContain('Gb');
    expect(texts).toContain('G#m');
    expect(texts).toContain('Abm');
  });

  it('marks the selection with aria-pressed', () => {
    const { getByLabelText } = render(
      <CircleOfFifths selected={{ position: 1, mode: 'major' }} onSelect={() => {}} />,
    );
    expect(getByLabelText('G mayor, 1 sostenido').getAttribute('aria-pressed')).toBe('true');
    expect(getByLabelText('D mayor, 2 sostenidos').getAttribute('aria-pressed')).toBe('false');
    expect(getByLabelText('E menor, 1 sostenido').getAttribute('aria-pressed')).toBe('false');
  });

  it('calls onSelect with position and mode on click', () => {
    const onSelect = vi.fn();
    const { getByLabelText } = render(<CircleOfFifths selected={C_MAJOR} onSelect={onSelect} />);
    fireEvent.click(getByLabelText('E menor, 1 sostenido'));
    expect(onSelect).toHaveBeenCalledWith({ position: 1, mode: 'minor' });
    fireEvent.click(getByLabelText('F mayor, 1 bemol'));
    expect(onSelect).toHaveBeenCalledWith({ position: 11, mode: 'major' });
  });

  it('selects with Enter and Space', () => {
    const onSelect = vi.fn();
    const { getByLabelText } = render(<CircleOfFifths selected={C_MAJOR} onSelect={onSelect} />);
    const key = getByLabelText('D mayor, 2 sostenidos');
    fireEvent.keyDown(key, { key: 'Enter' });
    fireEvent.keyDown(key, { key: ' ' });
    fireEvent.keyDown(key, { key: 'a' });
    expect(onSelect).toHaveBeenCalledTimes(2);
    expect(onSelect).toHaveBeenCalledWith({ position: 2, mode: 'major' });
  });

  it('marks the relative, dominant and subdominant of the selection', () => {
    const { getByLabelText } = render(
      <CircleOfFifths selected={{ position: 1, mode: 'major' }} onSelect={() => {}} />,
    );
    expect(getByLabelText('G mayor, 1 sostenido').classList.contains('selected')).toBe(true);
    expect(getByLabelText('E menor, 1 sostenido').classList.contains('relative')).toBe(true);
    expect(getByLabelText('D mayor, 2 sostenidos').classList.contains('dominant')).toBe(true);
    expect(getByLabelText('C mayor, sin alteraciones').classList.contains('subdominant')).toBe(true);
    expect(getByLabelText('A mayor, 3 sostenidos').classList.contains('dominant')).toBe(false);
  });
});
