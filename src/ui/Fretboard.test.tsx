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
    fireEvent.click(getByLabelText('Cuerda 2 (B), traste 3'));
    expect(onClick).toHaveBeenCalledWith(4, 3);
    fireEvent.click(getByLabelText('Cuerda 1 (E), al aire'));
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
    expect(queryByLabelText('Cuerda 6 (E), traste 12')).not.toBeNull();
    expect(queryByLabelText('Cuerda 6 (E), traste 13')).toBeNull();
  });

  it('activates a hit target with Enter and Space', () => {
    const onClick = vi.fn();
    const { getByLabelText } = render(
      <Fretboard fretCount={12} highlights={[]} onPositionClick={onClick} />,
    );
    const target = getByLabelText('Cuerda 5 (A), traste 5');
    fireEvent.keyDown(target, { key: 'Enter' });
    fireEvent.keyDown(target, { key: ' ' });
    expect(onClick).toHaveBeenCalledTimes(2);
    expect(onClick).toHaveBeenCalledWith(1, 5);
  });

  it('numbers the strings the guitarist way: string 1 is the highest-pitched', () => {
    const onClick = vi.fn();
    const { getByLabelText } = render(
      <Fretboard fretCount={12} highlights={[]} onPositionClick={onClick} />,
    );
    const openNotes = ['E', 'A', 'D', 'G', 'B', 'E']; // index 0 = lowest string
    openNotes.forEach((note, index) => {
      fireEvent.click(getByLabelText(`Cuerda ${6 - index} (${note}), al aire`));
      expect(onClick).toHaveBeenLastCalledWith(index, 0);
    });
    fireEvent.click(getByLabelText('Cuerda 1 (E), traste 12'));
    expect(onClick).toHaveBeenLastCalledWith(5, 12);
  });
});
