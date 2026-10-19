// @vitest-environment jsdom
import { cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Fretboard } from './Fretboard';

afterEach(cleanup);

describe('Fretboard', () => {
  it('renders fret numbers 1..fretCount', () => {
    const { container, rerender } = render(<Fretboard fretCount={24} highlights={[]} />);
    expect(container.querySelectorAll('.fret-number')).toHaveLength(24);
    rerender(<Fretboard fretCount={12} highlights={[]} />);
    expect(container.querySelectorAll('.fret-number')).toHaveLength(12);
  });

  it('draws one marker label per highlighted position', () => {
    const { container, getByText } = render(
      <Fretboard
        fretCount={12}
        highlights={[
          { string: 1, fret: 5, label: 'D', role: 'root' },
          { string: 2, fret: 7, label: 'A', role: 'other' },
        ]}
      />,
    );
    expect(container.querySelectorAll('.note-dot')).toHaveLength(2);
    expect(container.querySelectorAll('.note-dot.root')).toHaveLength(1);
    expect(getByText('D')).toBeTruthy();
  });

  it('calls onPositionClick with string index and fret', () => {
    const onClick = vi.fn();
    const { getByLabelText } = render(
      <Fretboard fretCount={12} highlights={[]} onPositionClick={onClick} />,
    );
    fireEvent.click(getByLabelText('String 5 (B), fret 3'));
    expect(onClick).toHaveBeenCalledWith(4, 3);
    fireEvent.click(getByLabelText('String 6 (E), open string'));
    expect(onClick).toHaveBeenCalledWith(5, 0);
  });

  it('shows open / muted indicators in the open column', () => {
    const { container } = render(
      <Fretboard
        fretCount={12}
        highlights={[]}
        openMarks={['open', 'muted', 'unset', 'unset', 'unset', 'unset']}
      />,
    );
    expect(container.querySelectorAll('.open-mark.open')).toHaveLength(1);
    expect(container.querySelectorAll('.open-mark.muted')).toHaveLength(1);
  });

  it('renders no hit targets without a click handler', () => {
    const { container } = render(<Fretboard fretCount={12} highlights={[]} />);
    expect(container.querySelectorAll('[role="button"]')).toHaveLength(0);
  });

  it('does not offer hit targets beyond the shown frets', () => {
    const { queryByLabelText } = render(
      <Fretboard fretCount={12} highlights={[]} onPositionClick={() => {}} />,
    );
    expect(queryByLabelText('String 1 (E), fret 12')).not.toBeNull();
    expect(queryByLabelText('String 1 (E), fret 13')).toBeNull();
  });

  it('activates a hit target with Enter and Space', () => {
    const onClick = vi.fn();
    const { getByLabelText } = render(
      <Fretboard fretCount={12} highlights={[]} onPositionClick={onClick} />,
    );
    const target = getByLabelText('String 2 (A), fret 5');
    fireEvent.keyDown(target, { key: 'Enter' });
    fireEvent.keyDown(target, { key: ' ' });
    expect(onClick).toHaveBeenCalledTimes(2);
    expect(onClick).toHaveBeenCalledWith(1, 5);
  });
});
