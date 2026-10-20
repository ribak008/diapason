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

  it('places fret numbers below the pink ring of the lowest string and inside the viewBox', () => {
    const { container } = render(<Fretboard fretCount={12} highlights={[]} />);
    const boardHeight = 150;
    const numberY = Number(container.querySelector('.fret-number')!.getAttribute('y'));
    expect(numberY).toBe(boardHeight + 26);
    const [, minY = 0, , height = 0] = container
      .querySelector('svg')!
      .getAttribute('viewBox')!
      .split(' ')
      .map(Number);
    expect(minY + height).toBeGreaterThanOrEqual(numberY + 4);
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

  it('draws a ring only on marked highlights and leaves dots and labels as they are', () => {
    const { container } = render(
      <Fretboard
        fretCount={12}
        highlights={[
          { string: 1, fret: 5, label: 'D', role: 'root', marked: true },
          { string: 2, fret: 7, label: 'A', role: 'other' },
          { string: 3, fret: 2, label: 'F#', role: 'other', marked: false },
        ]}
      />,
    );
    expect(container.querySelectorAll('.note-dot')).toHaveLength(3);
    expect(container.querySelectorAll('.note-dot.root')).toHaveLength(1);
    expect([...container.querySelectorAll('.note-dot text')].map((t) => t.textContent)).toEqual(['D', 'A', 'F#']);
    const rings = container.querySelectorAll('.note-ring');
    expect(rings).toHaveLength(1);
    expect(rings[0]?.parentElement?.classList.contains('root')).toBe(true);
  });

  it('centres the ring on its dot, with a larger radius, between the dot and the label', () => {
    const { container } = render(
      <Fretboard fretCount={12} highlights={[{ string: 4, fret: 0, label: 'B', role: 'other', marked: true }]} />,
    );
    const group = container.querySelector('.note-dot') as Element;
    const [dot, ring, label] = [...group.children];
    expect(dot?.tagName).toBe('circle');
    expect(dot?.classList.contains('note-ring')).toBe(false);
    expect(ring?.classList.contains('note-ring')).toBe(true);
    expect(label?.tagName).toBe('text');
    expect(ring?.getAttribute('cx')).toBe(dot?.getAttribute('cx'));
    expect(ring?.getAttribute('cy')).toBe(dot?.getAttribute('cy'));
    expect(Number(ring?.getAttribute('r'))).toBeGreaterThan(Number(dot?.getAttribute('r')));
  });

  it('draws no ring when no highlight is marked', () => {
    const { container } = render(
      <Fretboard fretCount={24} highlights={[{ string: 0, fret: 3, label: 'G', role: 'root' }]} />,
    );
    expect(container.querySelectorAll('.note-ring')).toHaveLength(0);
  });
});
