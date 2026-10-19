// @vitest-environment jsdom
import { cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { App } from './App';

afterEach(cleanup);

describe('App', () => {
  it('defaults to 24 frets and switches to 12', () => {
    const { container, getByLabelText } = render(<App />);
    expect(container.querySelectorAll('.fret-number')).toHaveLength(24);
    fireEvent.change(getByLabelText('Frets'), { target: { value: '12' } });
    expect(container.querySelectorAll('.fret-number')).toHaveLength(12);
  });

  it('highlights every position of the chosen note with no scale', () => {
    const { container, getByLabelText } = render(<App />);
    fireEvent.change(getByLabelText('Root note'), { target: { value: '2' } }); // D
    const dots = container.querySelectorAll('.note-dot');
    expect(dots.length).toBeGreaterThan(0);
    expect(container.querySelectorAll('.note-dot.root')).toHaveLength(dots.length);
  });

  it('highlights 5 distinct notes for A minor pentatonic', () => {
    const { container, getByLabelText } = render(<App />);
    fireEvent.change(getByLabelText('Root note'), { target: { value: '9' } });
    fireEvent.change(getByLabelText('Scale'), { target: { value: 'minor-pentatonic' } });
    const labels = new Set(
      [...container.querySelectorAll('.note-dot text')].map((t) => t.textContent),
    );
    expect(labels).toEqual(new Set(['A', 'C', 'D', 'E', 'G']));
  });

  it('switches display mode to degrees', () => {
    const { container, getByLabelText } = render(<App />);
    fireEvent.change(getByLabelText('Scale'), { target: { value: 'major' } });
    fireEvent.change(getByLabelText('Labels'), { target: { value: 'degrees' } });
    const labels = new Set(
      [...container.querySelectorAll('.note-dot text')].map((t) => t.textContent),
    );
    expect(labels).toEqual(new Set(['1', '2', '3', '4', '5', '6', '7']));
  });

  it('detects C major from clicks in chord mode and clears it', () => {
    const { getByRole, getByLabelText, container } = render(<App />);
    fireEvent.click(getByRole('tab', { name: 'Chord detector' }));
    fireEvent.click(getByLabelText('String 5 (B), open string')); // B string open
    fireEvent.click(getByLabelText('String 5 (B), open string')); // muted
    fireEvent.click(getByLabelText('String 5 (B), open string')); // unset
    fireEvent.click(getByLabelText('String 5 (B), fret 1')); // C
    fireEvent.click(getByLabelText('String 4 (G), open string')); // G open
    fireEvent.click(getByLabelText('String 3 (D), fret 2')); // E
    fireEvent.click(getByLabelText('String 2 (A), fret 3')); // C
    expect(container.querySelector('.chord-best')?.textContent).toBe('C');

    // Same fret again clears the string: only C-E-G minus E leaves a power-less dyad.
    fireEvent.click(getByLabelText('String 3 (D), fret 2'));
    expect(container.querySelector('.chord-best')?.textContent).not.toBe('C');

    fireEvent.click(getByRole('button', { name: 'Clear voicing' }));
    expect(container.querySelector('.chord-best')).toBeNull();
  });

  it('drops frets beyond the shown range when switching to 12 frets', () => {
    const { container, getByRole, getByLabelText } = render(<App />);
    fireEvent.click(getByRole('tab', { name: 'Chord detector' }));
    fireEvent.click(getByLabelText('String 2 (A), fret 14'));
    fireEvent.click(getByLabelText('String 3 (D), fret 14'));
    expect(container.querySelector('.chord-best')).not.toBeNull();
    fireEvent.change(getByLabelText('Frets'), { target: { value: '12' } });
    expect(container.querySelector('.chord-best')).toBeNull();
  });

  it('shows the empty state for a single sounding note', () => {
    const { container, getByRole, getByLabelText, getByText } = render(<App />);
    fireEvent.click(getByRole('tab', { name: 'Chord detector' }));
    fireEvent.click(getByLabelText('String 2 (A), fret 3'));
    expect(container.querySelector('.chord-best')).toBeNull();
    expect(getByText(/No chord detected/)).toBeTruthy();
  });

  it('names the third of open E major G#, on the board and in the panel', () => {
    const { container, getByRole, getByLabelText } = render(<App />);
    fireEvent.click(getByRole('tab', { name: 'Chord detector' }));
    fireEvent.click(getByLabelText('String 1 (E), open string')); // low E
    fireEvent.click(getByLabelText('String 2 (A), fret 2')); // B
    fireEvent.click(getByLabelText('String 3 (D), fret 2')); // E
    fireEvent.click(getByLabelText('String 4 (G), fret 1')); // G#
    fireEvent.click(getByLabelText('String 5 (B), open string'));
    fireEvent.click(getByLabelText('String 6 (E), open string'));
    expect(container.querySelector('.chord-best')?.textContent).toBe('E');
    const labels = [...container.querySelectorAll('.note-dot text')].map((t) => t.textContent);
    expect(labels).toContain('G#');
    expect(labels).not.toContain('Ab');
    expect(
      [...container.querySelectorAll('.tone-note')].map((n) => n.textContent),
    ).toEqual(['E', 'B', 'G#']);
  });

  it('says the notes do not match when several notes sound but no chord fits', () => {
    const { container, getByRole, getByLabelText, getByText } = render(<App />);
    fireEvent.click(getByRole('tab', { name: 'Chord detector' }));
    [
      'String 1 (E)',
      'String 2 (A)',
      'String 3 (D)',
      'String 4 (G)',
      'String 5 (B)',
      'String 6 (E)',
    ].forEach((s) => fireEvent.click(getByLabelText(`${s}, open string`)));
    expect(container.querySelector('.chord-best')).toBeNull();
    expect(getByText('No chord detected. These notes do not match a known chord.')).toBeTruthy();
  });

  it('explains how to use the open-string column in the chord detector', () => {
    const { getByRole, getByText } = render(<App />);
    fireEvent.click(getByRole('tab', { name: 'Chord detector' }));
    expect(
      getByText(
        'Click a fret to set one note per string. Click left of the nut to cycle open, muted and unset.',
      ),
    ).toBeTruthy();
  });

  it('opens the Key explorer and marks the seven notes of G major', () => {
    const { container, getByRole, getByLabelText } = render(<App />);
    fireEvent.click(getByRole('tab', { name: 'Key explorer' }));
    fireEvent.click(getByLabelText('G mayor, 1 sostenido'));
    const labels = new Set(
      [...container.querySelectorAll('.note-dot text')].map((t) => t.textContent),
    );
    expect(labels).toEqual(new Set(['G', 'A', 'B', 'C', 'D', 'E', 'F#']));
    const roots = new Set(
      [...container.querySelectorAll('.note-dot.root text')].map((t) => t.textContent),
    );
    expect(roots).toEqual(new Set(['G']));
  });

  it('selects E minor from the inner ring and shows G major as its relative', () => {
    const { container, getByRole, getByLabelText } = render(<App />);
    fireEvent.click(getByRole('tab', { name: 'Key explorer' }));
    fireEvent.click(getByLabelText('E menor, 1 sostenido'));
    expect(container.querySelector('.key-name')?.textContent).toBe('E menor');
    expect(container.querySelector('.key-relative')?.textContent).toBe('G mayor');
  });

  it('keeps the explorer selection when switching tabs', () => {
    const { container, getByRole, getByLabelText } = render(<App />);
    fireEvent.click(getByRole('tab', { name: 'Key explorer' }));
    fireEvent.click(getByLabelText('G mayor, 1 sostenido'));
    fireEvent.click(getByRole('tab', { name: 'Notes & scales' }));
    fireEvent.click(getByRole('tab', { name: 'Key explorer' }));
    expect(container.querySelector('.key-name')?.textContent).toBe('G mayor');
  });

  it('shares the label mode with the explorer tab', () => {
    const { container, getByRole, getByLabelText } = render(<App />);
    fireEvent.click(getByRole('tab', { name: 'Key explorer' }));
    fireEvent.change(getByLabelText('Labels'), { target: { value: 'degrees' } });
    const labels = new Set(
      [...container.querySelectorAll('.note-dot text')].map((t) => t.textContent),
    );
    expect(labels).toEqual(new Set(['1', '2', '3', '4', '5', '6', '7']));
    fireEvent.click(getByRole('tab', { name: 'Notes & scales' }));
    expect((getByLabelText('Labels') as HTMLSelectElement).value).toBe('degrees');
  });

  it('draws an idea of the key from the Key explorer tab', () => {
    const { container, getByRole, getByLabelText } = render(<App />);
    fireEvent.click(getByRole('tab', { name: 'Key explorer' }));
    fireEvent.click(getByLabelText('Degree V'));
    fireEvent.click(getByRole('button', { name: 'Vaug Gaug' }));
    const labels = new Set(
      [...container.querySelectorAll('.note-dot text')].map((t) => t.textContent),
    );
    expect(labels).toEqual(new Set(['G', 'B', 'D#']));
  });
});
