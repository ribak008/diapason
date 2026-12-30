// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_SETTINGS, generatePrompt } from '../core/practice';
import { C_MAJOR_PROMPT_DRAWS, CORRECT_MARKS, drawsThen, lcg } from '../test/voiceLeadingFixtures';
import { INVERSION_NAMES, QUALITY_NAMES, capitalize } from '../ui/practiceText';
import { App } from './App';

afterEach(cleanup);

/** Picks an option of a segmented control (radiogroup) by clicking its radio. */
const MODE_LABELS: Record<string, string> = {
  names: 'Nombres de notas',
  degrees: 'Grados de la escala',
  intervals: 'Intervalos',
};
/** Text of the checked radio of a segmented control. */
function checkedOption(group: 'Trastes' | 'Etiquetas'): string | undefined {
  const radios = within(screen.getByRole('radiogroup', { name: group })).getAllByRole('radio');
  return radios.find((r) => r.getAttribute('aria-checked') === 'true')?.textContent ?? undefined;
}
function choose(group: 'Trastes' | 'Etiquetas', option: string) {
  const name = group === 'Etiquetas' ? (MODE_LABELS[option] ?? option) : option;
  fireEvent.click(within(screen.getByRole('radiogroup', { name: group })).getByRole('radio', { name }));
}


describe('App', () => {
  it('shows the app name as the level-1 heading', () => {
    const { getByRole } = render(<App />);
    expect(getByRole('heading', { level: 1 }).textContent).toBe('Diappason');
  });

  it('renders the sidebar instead of the tab row', () => {
    const { container, getAllByRole, getByRole } = render(<App />);
    expect(container.querySelector('.tabs')).toBeNull();
    expect(getByRole('navigation', { name: 'Navegación' }).querySelector('[role="tablist"]')).not.toBeNull();
    expect(getAllByRole('tab').map((tab) => tab.textContent)).toEqual([
      'Notas y escalas',
      'Tonalidad',
      'Tríadas',
      'Constructor de acordes',
      'Detector de acordes',
      'Marcar tríadas',
      'Reconocer tríadas',
      'Intervalos',
      'Conducción de voces',
      'Afinador',
    ]);
  });

  it('shows the label setting only on the tabs that draw note labels', () => {
    const { getByRole, queryByRole } = render(<App />);
    fireEvent.click(getByRole('tab', { name: 'Detector de acordes' }));
    expect(queryByRole('radiogroup', { name: 'Etiquetas' })).toBeNull();
    expect(queryByRole('radiogroup', { name: 'Trastes' })).not.toBeNull();
    fireEvent.click(getByRole('tab', { name: 'Notas y escalas' }));
    expect(queryByRole('radiogroup', { name: 'Etiquetas' })).not.toBeNull();
  });

  it('defaults to 12 frets and switches to 24', () => {
    const { container } = render(<App />);
    expect(checkedOption('Trastes')).toBe('12');
    expect(container.querySelectorAll('.fret-number')).toHaveLength(12);
    choose('Trastes', '24');
    expect(container.querySelectorAll('.fret-number')).toHaveLength(24);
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
    choose('Etiquetas', 'degrees');
    const labels = new Set(
      [...container.querySelectorAll('.note-dot text')].map((t) => t.textContent),
    );
    expect(labels).toEqual(new Set(['1', '2', '3', '4', '5', '6', '7']));
  });

  it('detects C major from clicks in chord mode and clears it', () => {
    const { getByRole, getByLabelText, container } = render(<App />);
    fireEvent.click(getByRole('tab', { name: 'Detector de acordes' }));
    fireEvent.click(getByLabelText('Cuerda 2 (B), al aire')); // B string open
    fireEvent.click(getByLabelText('Cuerda 2 (B), al aire')); // muted
    fireEvent.click(getByLabelText('Cuerda 2 (B), al aire')); // unset
    fireEvent.click(getByLabelText('Cuerda 2 (B), traste 1')); // C
    fireEvent.click(getByLabelText('Cuerda 3 (G), al aire')); // G open
    fireEvent.click(getByLabelText('Cuerda 4 (D), traste 2')); // E
    fireEvent.click(getByLabelText('Cuerda 5 (A), traste 3')); // C
    expect(container.querySelector('.chord-best')?.textContent).toBe('C');

    // Same fret again clears the string: only C-E-G minus E leaves a power-less dyad.
    fireEvent.click(getByLabelText('Cuerda 4 (D), traste 2'));
    expect(container.querySelector('.chord-best')?.textContent).not.toBe('C');

    fireEvent.click(getByRole('button', { name: 'Borrar digitación' }));
    expect(container.querySelector('.chord-best')).toBeNull();
  });

  it('drops frets beyond the shown range when switching to 12 frets', () => {
    const { container, getByRole, getByLabelText } = render(<App />);
    fireEvent.click(getByRole('tab', { name: 'Detector de acordes' }));
    choose('Trastes', '24');
    fireEvent.click(getByLabelText('Cuerda 5 (A), traste 14'));
    fireEvent.click(getByLabelText('Cuerda 4 (D), traste 14'));
    expect(container.querySelector('.chord-best')).not.toBeNull();
    choose('Trastes', '12');
    expect(container.querySelector('.chord-best')).toBeNull();
  });

  it('shows the empty state for a single sounding note', () => {
    const { container, getByRole, getByLabelText, getByText } = render(<App />);
    fireEvent.click(getByRole('tab', { name: 'Detector de acordes' }));
    fireEvent.click(getByLabelText('Cuerda 5 (A), traste 3'));
    expect(container.querySelector('.chord-best')).toBeNull();
    expect(getByText(/No se detectó ningún acorde/)).toBeTruthy();
  });

  it('names the third of open E major G#, on the board and in the panel', () => {
    const { container, getByRole, getByLabelText } = render(<App />);
    fireEvent.click(getByRole('tab', { name: 'Detector de acordes' }));
    fireEvent.click(getByLabelText('Cuerda 6 (E), al aire')); // low E
    fireEvent.click(getByLabelText('Cuerda 5 (A), traste 2')); // B
    fireEvent.click(getByLabelText('Cuerda 4 (D), traste 2')); // E
    fireEvent.click(getByLabelText('Cuerda 3 (G), traste 1')); // G#
    fireEvent.click(getByLabelText('Cuerda 2 (B), al aire'));
    fireEvent.click(getByLabelText('Cuerda 1 (E), al aire'));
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
      'Cuerda 6 (E)',
      'Cuerda 5 (A)',
      'Cuerda 4 (D)',
      'Cuerda 3 (G)',
      'Cuerda 2 (B)',
      'Cuerda 1 (E)',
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
    fireEvent.click(getByRole('tab', { name: 'Tonalidad' }));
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
    fireEvent.click(getByRole('tab', { name: 'Tonalidad' }));
    fireEvent.click(getByLabelText('E menor, 1 sostenido'));
    expect(container.querySelector('.key-name')?.textContent).toBe('E menor');
    expect(container.querySelector('.key-relative')?.textContent).toBe('G mayor');
  });

  it('keeps the explorer selection when switching tabs', () => {
    const { container, getByRole, getByLabelText } = render(<App />);
    fireEvent.click(getByRole('tab', { name: 'Tonalidad' }));
    fireEvent.click(getByLabelText('G mayor, 1 sostenido'));
    fireEvent.click(getByRole('tab', { name: 'Notas y escalas' }));
    fireEvent.click(getByRole('tab', { name: 'Tonalidad' }));
    expect(container.querySelector('.key-name')?.textContent).toBe('G mayor');
  });

  it('shares the label mode with the explorer tab', () => {
    const { container, getByRole } = render(<App />);
    fireEvent.click(getByRole('tab', { name: 'Tonalidad' }));
    choose('Etiquetas', 'degrees');
    const labels = new Set(
      [...container.querySelectorAll('.note-dot text')].map((t) => t.textContent),
    );
    expect(labels).toEqual(new Set(['1', '2', '3', '4', '5', '6', '7']));
    fireEvent.click(getByRole('tab', { name: 'Notas y escalas' }));
    expect(checkedOption('Etiquetas')).toBe('Grados de la escala');
  });

  it('draws an idea of the key from the Key explorer tab', () => {
    const { container, getByRole, getByLabelText } = render(<App />);
    fireEvent.click(getByRole('tab', { name: 'Tonalidad' }));
    fireEvent.click(getByLabelText('Grado V'));
    fireEvent.click(getByRole('button', { name: 'Vaug Gaug' }));
    const labels = new Set(
      [...container.querySelectorAll('.note-dot text')].map((t) => t.textContent),
    );
    expect(labels).toEqual(new Set(['G', 'B', 'D#']));
  });

  it('opens the practice tab, shows a prompt and reveals the answer', () => {
    const values = [0.25, 0.423, 0, 0]; // string 5 (A), fret 5 = D, major, root position
    let i = 0;
    const spy = vi.spyOn(Math, 'random').mockImplementation(() => values[i++ % values.length] as number);
    try {
      const { container, getByRole, getByLabelText } = render(<App />);
      fireEvent.click(getByRole('tab', { name: 'Marcar tríadas' }));
      expect(container.querySelector('.practice-title')?.textContent).toBe('Cuerda 5, nota D');
      expect(container.querySelector('.practice-body')?.textContent).toBe(
        'Acorde mayor, posición fundamental',
      );
      expect(getByLabelText('Etiquetas')).toBeTruthy();
      expect(getByLabelText('Trastes')).toBeTruthy();
      fireEvent.click(getByRole('button', { name: 'Mostrar respuesta' }));
      const labels = new Set(
        [...container.querySelectorAll('.note-dot text')].map((t) => t.textContent),
      );
      expect(labels).toEqual(new Set(['D', 'F#', 'A']));
    } finally {
      spy.mockRestore();
    }
  });

  it('checks a clicked answer in the practice tab against the fret count chosen in the app', () => {
    const values = [0.25, 0.423, 0, 0]; // string 5 (A), fret 5 = D, major, root position
    let i = 0;
    const spy = vi.spyOn(Math, 'random').mockImplementation(() => values[i++ % values.length] as number);
    try {
      const { container, getByRole, getByLabelText } = render(<App />);
      fireEvent.click(getByRole('tab', { name: 'Marcar tríadas' }));
      choose('Trastes', '24');
      // The same triad one octave higher: only a 24-fret board has it.
      for (const name of ['Cuerda 5 (A), traste 17', 'Cuerda 4 (D), traste 16', 'Cuerda 3 (G), traste 14']) {
        fireEvent.click(getByLabelText(name));
      }
      fireEvent.click(getByRole('button', { name: 'Comprobar' }));
      expect(container.querySelector('.practice-status')?.textContent).toBe('Correcto.');
      expect(container.querySelector('.practice-score')?.textContent).toBe('Aciertos: 1 de 1');
    } finally {
      spy.mockRestore();
    }
  });
});

describe('App triad explorer', () => {
  it('opens the explorer with the three inversions of C major and the shared label and fret controls', () => {
    const { container, getByRole, getByLabelText, queryByLabelText } = render(<App />);
    fireEvent.click(getByRole('tab', { name: 'Tríadas' }));
    expect(getByRole('tab', { name: 'Tríadas' }).getAttribute('aria-selected')).toBe('true');
    expect(
      [...container.querySelectorAll('.shape-tag')].map((tag) => tag.textContent),
    ).toEqual(['★ Posición fundamental', 'Primera inversión', 'Segunda inversión']);
    expect(container.querySelectorAll('.note-dot')).toHaveLength(9);
    expect(getByLabelText('Raíz')).toBeTruthy();
    expect(getByLabelText('Tipo de acorde')).toBeTruthy();
    expect(getByLabelText('Grupo de cuerdas')).toBeTruthy();
    expect(getByLabelText('Etiquetas')).toBeTruthy();
    expect(getByLabelText('Trastes')).toBeTruthy();
    expect(queryByLabelText('Nota raíz')).toBeNull();
    expect(container.querySelectorAll('.fretboard .hit')).toHaveLength(0);
  });

  it('follows the label mode and the fret count chosen in the app', () => {
    const { container, getByRole } = render(<App />);
    fireEvent.click(getByRole('tab', { name: 'Tríadas' }));
    choose('Etiquetas', 'degrees');
    expect(
      new Set([...container.querySelectorAll('.note-dot text')].map((t) => t.textContent)),
    ).toEqual(new Set(['1', '3', '5']));
    expect(container.querySelectorAll('.shape-outline')).toHaveLength(3);
    choose('Trastes', '24');
    expect(container.querySelectorAll('.shape-outline')).toHaveLength(6);
    expect(container.querySelectorAll('.fret-number')).toHaveLength(24);
    fireEvent.click(getByRole('tab', { name: 'Notas y escalas' }));
    expect(checkedOption('Etiquetas')).toBe('Grados de la escala');
    expect(checkedOption('Trastes')).toBe('24');
  });

  it('leaves the other tabs as they were', () => {
    const { container, getByRole, getByLabelText } = render(<App />);
    fireEvent.click(getByRole('tab', { name: 'Tríadas' }));
    fireEvent.click(getByRole('tab', { name: 'Detector de acordes' }));
    expect(container.querySelectorAll('.shape-tag, .shape-outline, .triad-explorer')).toHaveLength(0);
    expect(getByLabelText('Cuerda 5 (A), traste 3')).toBeTruthy();
    fireEvent.click(getByRole('tab', { name: 'Notas y escalas' }));
    expect(getByLabelText('Nota raíz')).toBeTruthy();
    expect(container.querySelectorAll('.shape-outline')).toHaveLength(0);
  });
});

describe('App chord builder', () => {
  it('opens the builder with C major and the shared label and fret controls', () => {
    const { container, getByRole, getByLabelText, queryByLabelText } = render(<App />);
    fireEvent.click(getByRole('tab', { name: 'Constructor de acordes' }));
    expect(getByRole('tab', { name: 'Constructor de acordes' }).getAttribute('aria-selected')).toBe('true');
    expect(getByRole('heading', { name: 'C' })).toBeTruthy();
    expect(
      [...container.querySelectorAll('.tone-note')].map((tone) => tone.textContent),
    ).toEqual(['C', 'E', 'G']);
    for (const label of ['Raíz', 'Tipo base', 'Séptima', 'Novena', 'Oncena', 'Trecena', 'Etiquetas', 'Trastes']) {
      expect(getByLabelText(label), label).toBeTruthy();
    }
    expect(queryByLabelText('Nota raíz')).toBeNull();
    expect(container.querySelectorAll('.fretboard .hit')).toHaveLength(0);
  });

  it('draws the chord chosen in the builder and follows the label mode and the fret count of the app', () => {
    const { container, getByRole, getByLabelText } = render(<App />);
    fireEvent.click(getByRole('tab', { name: 'Constructor de acordes' }));
    fireEvent.change(getByLabelText('Séptima'), { target: { value: 'minor' } });
    fireEvent.change(getByLabelText('Novena'), { target: { value: 'flat' } });
    const labels = () =>
      new Set([...container.querySelectorAll('.note-dot text')].map((t) => t.textContent));
    expect(labels()).toEqual(new Set(['C', 'E', 'G', 'Bb', 'Db']));
    choose('Etiquetas', 'degrees');
    expect(labels()).toEqual(new Set(['1', '3', '5', 'b7', 'b9']));
    expect(container.querySelectorAll('.fret-number')).toHaveLength(12);
    choose('Trastes', '24');
    expect(container.querySelectorAll('.fret-number')).toHaveLength(24);
    fireEvent.click(getByRole('tab', { name: 'Notas y escalas' }));
    expect(checkedOption('Etiquetas')).toBe('Grados de la escala');
    expect(checkedOption('Trastes')).toBe('24');
  });

  it('resets the root, the base type and the extensions when the tab is left', () => {
    const { getByRole, getByLabelText } = render(<App />);
    fireEvent.click(getByRole('tab', { name: 'Constructor de acordes' }));
    fireEvent.change(getByLabelText('Raíz'), { target: { value: '2' } });
    fireEvent.change(getByLabelText('Tipo base'), { target: { value: 'min' } });
    fireEvent.change(getByLabelText('Séptima'), { target: { value: 'minor' } });
    expect(getByRole('heading', { name: 'Dm7' })).toBeTruthy();
    fireEvent.click(getByRole('tab', { name: 'Tríadas' }));
    fireEvent.click(getByRole('tab', { name: 'Constructor de acordes' }));
    expect((getByLabelText('Raíz') as HTMLSelectElement).value).toBe('0');
    expect((getByLabelText('Tipo base') as HTMLSelectElement).value).toBe('maj');
    expect((getByLabelText('Séptima') as HTMLSelectElement).value).toBe('none');
    expect(getByRole('heading', { name: 'C' })).toBeTruthy();
  });

  it('leaves the other tabs as they were', () => {
    const { container, getByRole, getByLabelText } = render(<App />);
    fireEvent.click(getByRole('tab', { name: 'Constructor de acordes' }));
    fireEvent.click(getByRole('tab', { name: 'Detector de acordes' }));
    expect(container.querySelectorAll('.chord-builder, .builder-name, .builder-warning')).toHaveLength(0);
    expect(getByLabelText('Cuerda 5 (A), traste 3')).toBeTruthy();
    fireEvent.click(getByRole('tab', { name: 'Tríadas' }));
    expect(container.querySelectorAll('.shape-tag')).toHaveLength(3);
    fireEvent.click(getByRole('tab', { name: 'Notas y escalas' }));
    expect(getByLabelText('Nota raíz')).toBeTruthy();
    expect(container.querySelectorAll('.chord-builder')).toHaveLength(0);
  });
});

describe('App interval practice', () => {
  it('shows the interval prompt and its buttons without the fretboard controls', () => {
    const { container, getByRole, getByText } = render(<App />);
    fireEvent.click(getByRole('tab', { name: 'Intervalos' }));
    expect(getByText('Repetir')).toBeTruthy();
    expect(getByText('Siguiente')).toBeTruthy();
    expect(container.querySelector('.interval-start')?.textContent).toMatch(/^Nota de partida: [A-G]/);
    expect(container.querySelectorAll('[role="radiogroup"]')).toHaveLength(0);
    expect(container.querySelector('main svg')).toBeNull();
  });

  it('brings the shared controls back when leaving the tab, and shows a prompt again on return', () => {
    const { container, getByRole } = render(<App />);
    fireEvent.click(getByRole('tab', { name: 'Intervalos' }));
    fireEvent.click(getByRole('tab', { name: 'Marcar tríadas' }));
    expect(container.querySelectorAll('[role="radiogroup"]')).toHaveLength(2);
    expect(container.querySelector('.interval-practice')).toBeNull();
    fireEvent.click(getByRole('tab', { name: 'Intervalos' }));
    expect(container.querySelector('.interval-name')?.textContent).toBeTruthy();
  });

  it('keeps the timer settings when leaving the tab and coming back', () => {
    const { getByRole, getByLabelText } = render(<App />);
    fireEvent.click(getByRole('tab', { name: 'Intervalos' }));
    fireEvent.click(getByLabelText('Temporizador'));
    fireEvent.change(getByLabelText('Segundos'), { target: { value: '20' } });
    fireEvent.click(getByRole('tab', { name: 'Marcar tríadas' }));
    fireEvent.click(getByRole('tab', { name: 'Intervalos' }));
    expect((getByLabelText('Temporizador') as HTMLInputElement).checked).toBe(true);
    expect((getByLabelText('Segundos') as HTMLInputElement).value).toBe('20');
  });
});

describe('App voice leading', () => {
  it('shows the label and fret controls in Conducción de voces', () => {
    const { getByRole, getByLabelText, queryByLabelText } = render(<App />);
    fireEvent.click(getByRole('tab', { name: 'Conducción de voces' }));
    expect(getByRole('tab', { name: 'Conducción de voces' }).getAttribute('aria-selected')).toBe('true');
    expect(getByLabelText('Etiquetas')).toBeTruthy();
    expect(getByLabelText('Trastes')).toBeTruthy();
    expect(queryByLabelText('Nota raíz')).toBeNull();
  });

  it('keeps the string sets when leaving and returning to the tab', () => {
    const { getByRole, getByLabelText } = render(<App />);
    fireEvent.click(getByRole('tab', { name: 'Conducción de voces' }));
    expect((getByLabelText('Cuerdas 6-5-4') as HTMLInputElement).checked).toBe(true);
    fireEvent.click(getByLabelText('Cuerdas 6-5-4'));
    expect((getByLabelText('Cuerdas 6-5-4') as HTMLInputElement).checked).toBe(false);
    fireEvent.click(getByRole('tab', { name: 'Notas y escalas' }));
    fireEvent.click(getByRole('tab', { name: 'Conducción de voces' }));
    expect((getByLabelText('Cuerdas 6-5-4') as HTMLInputElement).checked).toBe(false);
  });

  it('keeps the voice-leading score when leaving and returning to the tab', () => {
    const { container, getByRole, getByLabelText } = render(<App />);
    fireEvent.click(getByRole('tab', { name: 'Conducción de voces' }));
    for (const label of ['Cuerdas 6-5-4', 'Cuerdas 5-4-3', 'Cuerdas 4-3-2']) fireEvent.click(getByLabelText(label));
    fireEvent.click(getByRole('button', { name: 'Siguiente' })); // a new prompt, now on strings 3-2-1 only
    for (const step of Array.from(container.querySelectorAll<HTMLButtonElement>('.voice-step'))) {
      fireEvent.click(step);
      for (const name of ['Cuerda 3 (G), al aire', 'Cuerda 2 (B), al aire', 'Cuerda 1 (E), al aire']) {
        fireEvent.click(getByLabelText(name));
      }
    }
    fireEvent.click(getByRole('button', { name: 'Comprobar progresión' }));
    const score = container.querySelector('.practice-score')?.textContent;
    expect(score).toMatch(/^Aciertos: [01] de 1$/);
    fireEvent.click(getByRole('tab', { name: 'Notas y escalas' }));
    fireEvent.click(getByRole('tab', { name: 'Conducción de voces' }));
    expect(container.querySelector('.practice-score')?.textContent).toBe(score);
  });

  it('keeps the streak across tab changes', () => {
    vi.spyOn(Math, 'random').mockImplementation(drawsThen(C_MAJOR_PROMPT_DRAWS, lcg(3)));
    try {
      const { container, getByRole, getByLabelText } = render(<App />);
      fireEvent.click(getByRole('tab', { name: 'Conducción de voces' }));
      fireEvent.click(getByRole('radio', { name: '24' }));
      const steps = Array.from(container.querySelectorAll<HTMLButtonElement>('.voice-step'));
      steps.forEach((step, index) => {
        fireEvent.click(step);
        const [a, b, c] = CORRECT_MARKS[index]!;
        fireEvent.click(getByLabelText(`Cuerda 3 (G), traste ${a}`));
        fireEvent.click(getByLabelText(`Cuerda 2 (B), traste ${b}`));
        fireEvent.click(getByLabelText(`Cuerda 1 (E), traste ${c}`));
      });
      fireEvent.click(getByRole('button', { name: 'Comprobar progresión' }));
      expect(container.querySelector('.streak')?.textContent).toBe('Racha: 1');
      fireEvent.click(getByRole('tab', { name: 'Notas y escalas' }));
      fireEvent.click(getByRole('tab', { name: 'Conducción de voces' }));
      expect(container.querySelector('.streak')?.textContent).toBe('Racha: 1');
    } finally {
      vi.restoreAllMocks();
    }
  });
});

describe('App triad recognition', () => {
  it('opens the "Reconocer tríadas" tab and shows its question', () => {
    const { getByRole } = render(<App />);
    fireEvent.click(getByRole('tab', { name: 'Reconocer tríadas' }));
    expect(getByRole('tab', { name: 'Reconocer tríadas' }).getAttribute('aria-selected')).toBe('true');
    expect(getByRole('heading', { name: '¿Qué tríada es?' })).toBeTruthy();
  });

  it('shows the label and fret controls in "Reconocer tríadas"', () => {
    const { getByRole, getByLabelText } = render(<App />);
    fireEvent.click(getByRole('tab', { name: 'Reconocer tríadas' }));
    expect(getByLabelText('Etiquetas')).toBeTruthy();
    expect(getByLabelText('Trastes')).toBeTruthy();
  });

  it('keeps the score and the filters when switching tabs and back', () => {
    const { getByRole, getByLabelText, container } = render(<App />);
    fireEvent.click(getByRole('tab', { name: 'Reconocer tríadas' }));
    fireEvent.click(getByLabelText('Aumentado'));
    fireEvent.click(getByLabelText('Cuerdas 6-5-4'));
    const types = within(getByRole('group', { name: 'Tipo' })).getAllByRole('button');
    const inversions = within(getByRole('group', { name: 'Inversión' })).getAllByRole('button');
    fireEvent.click(types[0] as Element);
    fireEvent.click(inversions[0] as Element);
    fireEvent.click(getByRole('button', { name: 'Comprobar' }));
    const score = container.querySelector('.practice-score')?.textContent ?? '';
    expect(score).toMatch(/^Aciertos: [01] de 1/);
    fireEvent.click(getByRole('tab', { name: 'Notas y escalas' }));
    fireEvent.click(getByRole('tab', { name: 'Reconocer tríadas' }));
    expect(container.querySelector('.practice-score')?.textContent).toBe(score);
    expect((getByLabelText('Aumentado') as HTMLInputElement).checked).toBe(false);
    expect((getByLabelText('Cuerdas 6-5-4') as HTMLInputElement).checked).toBe(false);
    expect((getByLabelText('Mayor') as HTMLInputElement).checked).toBe(true);
    expect((getByRole('radio', { name: 'Ver' }) as HTMLInputElement).checked).toBe(true);
  });

  it('keeps the streak across tab changes', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0);
    try {
      const prompt = generatePrompt(DEFAULT_SETTINGS, () => 0);
      const { getByRole, container } = render(<App />);
      fireEvent.click(getByRole('tab', { name: 'Reconocer tríadas' }));
      fireEvent.click(
        within(getByRole('group', { name: 'Tipo' })).getByRole('button', {
          name: capitalize(QUALITY_NAMES[prompt.quality]),
        }),
      );
      fireEvent.click(
        within(getByRole('group', { name: 'Inversión' })).getByRole('button', {
          name: capitalize(INVERSION_NAMES[prompt.inversion]),
        }),
      );
      fireEvent.click(getByRole('button', { name: 'Comprobar' }));
      expect(container.querySelector('.streak')?.textContent).toBe('Racha: 1');
      fireEvent.click(getByRole('tab', { name: 'Notas y escalas' }));
      fireEvent.click(getByRole('tab', { name: 'Reconocer tríadas' }));
      expect(container.querySelector('.streak')?.textContent).toBe('Racha: 1');
    } finally {
      vi.restoreAllMocks();
    }
  });
});

describe('App tuner', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('opens the "Afinador" tab without touching the microphone or showing the shared settings', () => {
    const getUserMedia = vi.fn();
    vi.stubGlobal('navigator', { mediaDevices: { getUserMedia } });
    const { getByRole, queryByRole } = render(<App />);
    fireEvent.click(getByRole('tab', { name: 'Afinador' }));
    expect(getByRole('button', { name: 'Activar micrófono' })).toBeDefined();
    expect(queryByRole('radiogroup', { name: 'Etiquetas' })).toBeNull();
    expect(queryByRole('radiogroup', { name: 'Trastes' })).toBeNull();
    expect(getUserMedia).not.toHaveBeenCalled();
  });

  it('keeps the chosen input across tab changes', async () => {
    const track = { stop: vi.fn(), addEventListener: vi.fn() };
    const getUserMedia = vi.fn(async () => ({ getTracks: () => [track], getAudioTracks: () => [track] }));
    const enumerateDevices = async () => [{ kind: 'audioinput', deviceId: 'b', label: 'Interfaz' }];
    vi.stubGlobal('navigator', { mediaDevices: { getUserMedia, enumerateDevices } });
    vi.stubGlobal(
      'AudioContext',
      class {
        state = 'running';
        sampleRate = 48000;
        close = async () => undefined;
        createMediaStreamSource = () => ({ connect: () => undefined });
        createAnalyser = () => ({ fftSize: 0, getFloatTimeDomainData: () => undefined });
      },
    );
    const { getByRole, getByLabelText, findByRole } = render(<App />);
    fireEvent.click(getByRole('tab', { name: 'Afinador' }));
    fireEvent.click(getByRole('button', { name: 'Activar micrófono' }));
    await findByRole('option', { name: 'Interfaz' });
    fireEvent.change(getByLabelText('Entrada'), { target: { value: 'b' } });
    await findByRole('button', { name: 'Detener micrófono' });
    fireEvent.click(getByRole('tab', { name: 'Notas y escalas' }));
    fireEvent.click(getByRole('tab', { name: 'Afinador' }));
    expect((getByLabelText('Entrada') as HTMLSelectElement).value).toBe('b');
    expect(getByRole('button', { name: 'Activar micrófono' })).toBeDefined();
  });
});
