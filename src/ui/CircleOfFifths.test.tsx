// @vitest-environment jsdom
import { cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CircleOfFifths, CircleSelection } from './CircleOfFifths';

afterEach(cleanup);

const C_MAJOR: CircleSelection = { position: 0, mode: 'major' };

describe('CircleOfFifths', () => {
  it('renders 24 key buttons', () => {
    const { container } = render(<CircleOfFifths selected={C_MAJOR} onSelect={() => {}} />);
    expect(container.querySelectorAll('[role="button"]')).toHaveLength(24);
  });

  it('names every key with its signature, and the enharmonic alternative', () => {
    const { getByLabelText } = render(<CircleOfFifths selected={C_MAJOR} onSelect={() => {}} />);
    expect(getByLabelText('C major, no sharps or flats')).toBeTruthy();
    expect(getByLabelText('G major, 1 sharp')).toBeTruthy();
    expect(getByLabelText('E minor, 1 sharp')).toBeTruthy();
    expect(getByLabelText('F major, 1 flat')).toBeTruthy();
    expect(getByLabelText('F# major, 6 sharps (also Gb major)')).toBeTruthy();
    expect(getByLabelText('Db major, 5 flats (also C# major)')).toBeTruthy();
    expect(getByLabelText('Bb minor, 5 flats (also A# minor)')).toBeTruthy();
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
    expect(getByLabelText('G major, 1 sharp').getAttribute('aria-pressed')).toBe('true');
    expect(getByLabelText('D major, 2 sharps').getAttribute('aria-pressed')).toBe('false');
    expect(getByLabelText('E minor, 1 sharp').getAttribute('aria-pressed')).toBe('false');
  });

  it('calls onSelect with position and mode on click', () => {
    const onSelect = vi.fn();
    const { getByLabelText } = render(<CircleOfFifths selected={C_MAJOR} onSelect={onSelect} />);
    fireEvent.click(getByLabelText('E minor, 1 sharp'));
    expect(onSelect).toHaveBeenCalledWith({ position: 1, mode: 'minor' });
    fireEvent.click(getByLabelText('F major, 1 flat'));
    expect(onSelect).toHaveBeenCalledWith({ position: 11, mode: 'major' });
  });

  it('selects with Enter and Space', () => {
    const onSelect = vi.fn();
    const { getByLabelText } = render(<CircleOfFifths selected={C_MAJOR} onSelect={onSelect} />);
    const key = getByLabelText('D major, 2 sharps');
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
    expect(getByLabelText('G major, 1 sharp').classList.contains('selected')).toBe(true);
    expect(getByLabelText('E minor, 1 sharp').classList.contains('relative')).toBe(true);
    expect(getByLabelText('D major, 2 sharps').classList.contains('dominant')).toBe(true);
    expect(getByLabelText('C major, no sharps or flats').classList.contains('subdominant')).toBe(true);
    expect(getByLabelText('A major, 3 sharps').classList.contains('dominant')).toBe(false);
  });
});
