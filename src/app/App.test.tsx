// @vitest-environment jsdom
import { cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { App } from './App';

afterEach(cleanup);

describe('App', () => {
  it('defaults to 24 frets and switches to 12', () => {
    const { container, getByLabelText } = render(<App />);
    expect(container.querySelectorAll('.fret-number')).toHaveLength(24);
    fireEvent.change(getByLabelText('Trastes'), { target: { value: '12' } });
    expect(container.querySelectorAll('.fret-number')).toHaveLength(12);
  });

  it('highlights every position of the chosen note with no scale', () => {
    const { container, getByLabelText } = render(<App />);
    fireEvent.change(getByLabelText('Nota raíz'), { target: { value: '2' } }); // D
    const dots = container.querySelectorAll('.note-dot');
    expect(dots.length).toBeGreaterThan(0);
    expect(container.querySelectorAll('.note-dot.root')).toHaveLength(dots.length);
  });

  it('highlights 5 distinct notes for A minor pentatonic', () => {
    const { container, getByLabelText } = render(<App />);
    fireEvent.change(getByLabelText('Nota raíz'), { target: { value: '9' } });
    fireEvent.change(getByLabelText('Escala'), { target: { value: 'minor-pentatonic' } });
    const labels = new Set(
      [...container.querySelectorAll('.note-dot text')].map((t) => t.textContent),
    );
    expect(labels).toEqual(new Set(['A', 'C', 'D', 'E', 'G']));
  });

  it('switches display mode to degrees', () => {
    const { container, getByLabelText } = render(<App />);
    fireEvent.change(getByLabelText('Escala'), { target: { value: 'major' } });
    fireEvent.change(getByLabelText('Etiquetas'), { target: { value: 'degrees' } });
    const labels = new Set(
      [...container.querySelectorAll('.note-dot text')].map((t) => t.textContent),
    );
    expect(labels).toEqual(new Set(['1', '2', '3', '4', '5', '6', '7']));
  });

  it('detects C major from clicks in chord mode and clears it', () => {
    const { getByRole, getByLabelText, container } = render(<App />);
    fireEvent.click(getByRole('tab', { name: 'Detector de acordes' }));
    fireEvent.click(getByLabelText('Cuerda 5 (B), al aire')); // B string open
    fireEvent.click(getByLabelText('Cuerda 5 (B), al aire')); // muted
    fireEvent.click(getByLabelText('Cuerda 5 (B), al aire')); // unset
    fireEvent.click(getByLabelText('Cuerda 5 (B), traste 1')); // C
    fireEvent.click(getByLabelText('Cuerda 4 (G), al aire')); // G open
    fireEvent.click(getByLabelText('Cuerda 3 (D), traste 2')); // E
    fireEvent.click(getByLabelText('Cuerda 2 (A), traste 3')); // C
    expect(container.querySelector('.chord-best')?.textContent).toBe('C');

    // Same fret again clears the string: only C-E-G minus E leaves a power-less dyad.
    fireEvent.click(getByLabelText('Cuerda 3 (D), traste 2'));
    expect(container.querySelector('.chord-best')?.textContent).not.toBe('C');

    fireEvent.click(getByRole('button', { name: 'Borrar digitación' }));
    expect(container.querySelector('.chord-best')).toBeNull();
  });

  it('drops frets beyond the shown range when switching to 12 frets', () => {
    const { container, getByRole, getByLabelText } = render(<App />);
    fireEvent.click(getByRole('tab', { name: 'Detector de acordes' }));
    fireEvent.click(getByLabelText('Cuerda 2 (A), traste 14'));
    fireEvent.click(getByLabelText('Cuerda 3 (D), traste 14'));
    expect(container.querySelector('.chord-best')).not.toBeNull();
    fireEvent.change(getByLabelText('Trastes'), { target: { value: '12' } });
    expect(container.querySelector('.chord-best')).toBeNull();
  });

  it('shows the empty state for a single sounding note', () => {
    const { container, getByRole, getByLabelText, getByText } = render(<App />);
    fireEvent.click(getByRole('tab', { name: 'Detector de acordes' }));
    fireEvent.click(getByLabelText('Cuerda 2 (A), traste 3'));
    expect(container.querySelector('.chord-best')).toBeNull();
    expect(getByText(/No se detectó ningún acorde/)).toBeTruthy();
  });

  it('names the third of open E major G#, on the board and in the panel', () => {
    const { container, getByRole, getByLabelText } = render(<App />);
    fireEvent.click(getByRole('tab', { name: 'Detector de acordes' }));
    fireEvent.click(getByLabelText('Cuerda 1 (E), al aire')); // low E
    fireEvent.click(getByLabelText('Cuerda 2 (A), traste 2')); // B
    fireEvent.click(getByLabelText('Cuerda 3 (D), traste 2')); // E
    fireEvent.click(getByLabelText('Cuerda 4 (G), traste 1')); // G#
    fireEvent.click(getByLabelText('Cuerda 5 (B), al aire'));
    fireEvent.click(getByLabelText('Cuerda 6 (E), al aire'));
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
    fireEvent.click(getByRole('tab', { name: 'Detector de acordes' }));
    [
      'Cuerda 1 (E)',
      'Cuerda 2 (A)',
      'Cuerda 3 (D)',
      'Cuerda 4 (G)',
      'Cuerda 5 (B)',
      'Cuerda 6 (E)',
    ].forEach((s) => fireEvent.click(getByLabelText(`${s}, al aire`)));
    expect(container.querySelector('.chord-best')).toBeNull();
    expect(getByText('No se detectó ningún acorde. Estas notas no forman un acorde conocido.')).toBeTruthy();
  });

  it('explains how to use the open-string column in the chord detector', () => {
    const { getByRole, getByText } = render(<App />);
    fireEvent.click(getByRole('tab', { name: 'Detector de acordes' }));
    expect(
      getByText(
        'Haz clic en un traste para fijar una nota por cuerda. Haz clic a la izquierda de la cejuela para alternar entre cuerda al aire, silenciada y sin definir.',
      ),
    ).toBeTruthy();
  });

  it('opens the Key explorer and marks the seven notes of G major', () => {
    const { container, getByRole, getByLabelText } = render(<App />);
    fireEvent.click(getByRole('tab', { name: 'Explorador de tonalidad' }));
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
    fireEvent.click(getByRole('tab', { name: 'Explorador de tonalidad' }));
    fireEvent.click(getByLabelText('E menor, 1 sostenido'));
    expect(container.querySelector('.key-name')?.textContent).toBe('E menor');
    expect(container.querySelector('.key-relative')?.textContent).toBe('G mayor');
  });

  it('keeps the explorer selection when switching tabs', () => {
    const { container, getByRole, getByLabelText } = render(<App />);
    fireEvent.click(getByRole('tab', { name: 'Explorador de tonalidad' }));
    fireEvent.click(getByLabelText('G mayor, 1 sostenido'));
    fireEvent.click(getByRole('tab', { name: 'Notas y escalas' }));
    fireEvent.click(getByRole('tab', { name: 'Explorador de tonalidad' }));
    expect(container.querySelector('.key-name')?.textContent).toBe('G mayor');
  });

  it('shares the label mode with the explorer tab', () => {
    const { container, getByRole, getByLabelText } = render(<App />);
    fireEvent.click(getByRole('tab', { name: 'Explorador de tonalidad' }));
    fireEvent.change(getByLabelText('Etiquetas'), { target: { value: 'degrees' } });
    const labels = new Set(
      [...container.querySelectorAll('.note-dot text')].map((t) => t.textContent),
    );
    expect(labels).toEqual(new Set(['1', '2', '3', '4', '5', '6', '7']));
    fireEvent.click(getByRole('tab', { name: 'Notas y escalas' }));
    expect((getByLabelText('Etiquetas') as HTMLSelectElement).value).toBe('degrees');
  });

  it('draws an idea of the key from the Key explorer tab', () => {
    const { container, getByRole, getByLabelText } = render(<App />);
    fireEvent.click(getByRole('tab', { name: 'Explorador de tonalidad' }));
    fireEvent.click(getByLabelText('Degree V'));
    fireEvent.click(getByRole('button', { name: 'Vaug Gaug' }));
    const labels = new Set(
      [...container.querySelectorAll('.note-dot text')].map((t) => t.textContent),
    );
    expect(labels).toEqual(new Set(['G', 'B', 'D#']));
  });
});
