// @vitest-environment jsdom
import { cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { PracticePanel } from './PracticePanel';
import { noteCenterX, stringY } from './geometry';

afterEach(cleanup);

/** A random source that returns the given values in a loop. */
const sequence = (values: readonly number[]) => {
  let i = 0;
  return () => values[i++ % values.length] as number;
};

// First prompt: string 5 (A), fret 5 = D, major, root position.
// Second prompt: string 2 (B), fret 3 = D, diminished, first inversion.
const TWO_PROMPTS = [0.25, 0.423, 0, 0, 0.75, 0.269, 0.5, 0.4];

const renderPanel = (values: readonly number[] = TWO_PROMPTS, labelMode: 'names' | 'degrees' | 'intervals' = 'names') =>
  render(<PracticePanel labelMode={labelMode} fretCount={12} random={sequence(values)} />);

const text = (container: HTMLElement, selector: string) => container.querySelector(selector)?.textContent;
const dotLabels = (container: HTMLElement, selector = '.note-dot text') =>
  new Set([...container.querySelectorAll(selector)].map((t) => t.textContent));

describe('PracticePanel', () => {
  it('shows the prompt', () => {
    const { container } = renderPanel();
    expect(text(container, '.practice-title')).toBe('Cuerda 5 (A), nota D');
    expect(text(container, '.practice-body')).toBe('Acorde mayor, posición fundamental');
    expect(text(container, '.practice-score')).toBe('Aciertos: 0 de 0');
  });

  it('hides the answer and the fretboard notes until revealed', () => {
    const { container, queryByText } = renderPanel();
    expect(container.querySelector('.practice-answer')).toBeNull();
    expect(container.querySelectorAll('.note-dot')).toHaveLength(0);
    expect(queryByText('Respuesta')).toBeNull();
  });

  it('reveals the chord, the bass note and draws its notes with only the root distinct', () => {
    const { container, getByRole } = renderPanel();
    fireEvent.click(getByRole('button', { name: 'Mostrar respuesta' }));
    expect(text(container, '.answer-name')).toBe('D');
    expect(text(container, '.answer-bass')).toBe('Nota en el bajo: D');
    const notes = [...container.querySelectorAll('.practice-answer .tone-note')].map((n) => n.textContent);
    expect(notes).toEqual(['D', 'F#', 'A']);
    expect(dotLabels(container)).toEqual(new Set(['D', 'F#', 'A']));
    expect(dotLabels(container, '.note-dot.root text')).toEqual(new Set(['D']));
  });

  it('labels the revealed notes by degree or interval relative to the chord root', () => {
    const degrees = renderPanel(TWO_PROMPTS, 'degrees');
    fireEvent.click(degrees.getByRole('button', { name: 'Mostrar respuesta' }));
    expect(dotLabels(degrees.container)).toEqual(new Set(['1', '3', '5']));
    cleanup();
    const intervals = renderPanel(TWO_PROMPTS, 'intervals');
    fireEvent.click(intervals.getByRole('button', { name: 'Mostrar respuesta' }));
    expect(dotLabels(intervals.container)).toEqual(new Set(['J1', 'M3', 'J5']));
  });

  it('grades only after revealing, only once per prompt, and counts the session', () => {
    const { container, getByRole } = renderPanel();
    const acerte = getByRole('button', { name: 'Acerté' }) as HTMLButtonElement;
    const falle = getByRole('button', { name: 'Fallé' }) as HTMLButtonElement;
    expect(acerte.disabled).toBe(true);
    expect(falle.disabled).toBe(true);
    fireEvent.click(getByRole('button', { name: 'Mostrar respuesta' }));
    expect(acerte.disabled).toBe(false);
    fireEvent.click(acerte);
    expect(text(container, '.practice-score')).toBe('Aciertos: 1 de 1');
    expect(acerte.disabled).toBe(true);
    expect(falle.disabled).toBe(true);
    fireEvent.click(getByRole('button', { name: 'Siguiente' }));
    expect(acerte.disabled).toBe(true);
    fireEvent.click(getByRole('button', { name: 'Mostrar respuesta' }));
    fireEvent.click(falle);
    expect(text(container, '.practice-score')).toBe('Aciertos: 1 de 2');
  });

  it('moves to the next prompt, hides the answer again and describes the inversion bass', () => {
    const { container, getByRole } = renderPanel();
    fireEvent.click(getByRole('button', { name: 'Mostrar respuesta' }));
    fireEvent.click(getByRole('button', { name: 'Siguiente' }));
    expect(text(container, '.practice-title')).toBe('Cuerda 2 (B), nota D');
    expect(text(container, '.practice-body')).toBe(
      'Acorde disminuido, primera inversión (la 3.ª menor en el bajo)',
    );
    expect(container.querySelector('.practice-answer')).toBeNull();
    expect(container.querySelectorAll('.note-dot')).toHaveLength(0);
    fireEvent.click(getByRole('button', { name: 'Mostrar respuesta' }));
    expect(text(container, '.answer-name')).toBe('Ddim');
    expect(text(container, '.answer-bass')).toBe('Nota en el bajo: F');
  });

  it('starts with every chord type and inversion enabled', () => {
    const { getByLabelText } = renderPanel();
    for (const name of [
      'Mayor',
      'Menor',
      'Disminuido',
      'Aumentado',
      'Mayor con 5.ª bemol',
      'Posición fundamental',
      'Primera inversión',
      'Segunda inversión',
    ]) {
      expect((getByLabelText(name) as HTMLInputElement).checked).toBe(true);
    }
  });

  it('never lets a settings group become empty', () => {
    const { getByLabelText } = renderPanel();
    const names = ['Mayor', 'Menor', 'Disminuido', 'Aumentado', 'Mayor con 5.ª bemol'];
    for (const name of names) fireEvent.click(getByLabelText(name));
    const checked = names.filter((name) => (getByLabelText(name) as HTMLInputElement).checked);
    expect(checked).toEqual(['Mayor con 5.ª bemol']);
  });

  it('applies changed settings to the NEXT prompt, not to the current one', () => {
    const { container, getByLabelText, getByRole } = renderPanel();
    for (const name of ['Mayor', 'Menor', 'Disminuido', 'Mayor con 5.ª bemol']) {
      fireEvent.click(getByLabelText(name));
    }
    for (const name of ['Posición fundamental', 'Primera inversión']) {
      fireEvent.click(getByLabelText(name));
    }
    expect(text(container, '.practice-body')).toBe('Acorde mayor, posición fundamental');
    fireEvent.click(getByRole('button', { name: 'Siguiente' }));
    expect(text(container, '.practice-body')).toBe(
      'Acorde aumentado, segunda inversión (la 5.ª aumentada en el bajo)',
    );
  });

  it('starts with the four string sets enabled', () => {
    const { getByLabelText } = renderPanel();
    for (const name of ['Cuerdas 6-5-4', 'Cuerdas 5-4-3', 'Cuerdas 4-3-2', 'Cuerdas 3-2-1']) {
      expect((getByLabelText(name) as HTMLInputElement).checked, name).toBe(true);
    }
  });

  it('never lets the string set group become empty', () => {
    const { getByLabelText } = renderPanel();
    const names = ['Cuerdas 6-5-4', 'Cuerdas 5-4-3', 'Cuerdas 4-3-2', 'Cuerdas 3-2-1'];
    for (const name of names) fireEvent.click(getByLabelText(name));
    const checked = names.filter((name) => (getByLabelText(name) as HTMLInputElement).checked);
    expect(checked).toEqual(['Cuerdas 3-2-1']);
    fireEvent.click(getByLabelText('Cuerdas 5-4-3'));
    expect((getByLabelText('Cuerdas 5-4-3') as HTMLInputElement).checked).toBe(true);
  });

  it('applies a changed string set to the NEXT prompt and skips prompts on the disabled sets', () => {
    // Prompt 1: D major on strings 5-4-3. Without a restriction, prompt 2 would be D diminished (string 2 (B), strings 4-3-2);
    // with only strings 3-2-1 enabled that draw is rejected and the next one is used: G string, fret 6, root position.
    const values = [0.25, 0.423, 0, 0, 0.75, 0.269, 0.5, 0.4, 0.5, 0.5, 0, 0];
    const { container, getByLabelText, getByRole } = renderPanel(values);
    for (const name of ['Cuerdas 6-5-4', 'Cuerdas 5-4-3', 'Cuerdas 4-3-2']) fireEvent.click(getByLabelText(name));
    expect(text(container, '.practice-title')).toBe('Cuerda 5 (A), nota D');
    fireEvent.click(getByRole('button', { name: 'Siguiente' }));
    expect(text(container, '.practice-title')).toBe('Cuerda 3 (G), nota Db');
    expect(text(container, '.practice-body')).toBe('Acorde mayor, posición fundamental');
  });
});

describe('PracticePanel triad marking', () => {
  const STRING_COUNT = 6;
  const BOARD_WIDTH = 1000; // mirrors Fretboard.tsx
  const BOARD_HEIGHT = 150;

  type Center = readonly [number, number];
  const byPosition = (a: Center, b: Center) => a[1] - b[1] || a[0] - b[0];
  const ringCenters = (container: HTMLElement): Center[] =>
    [...container.querySelectorAll('.note-ring')]
      .map((ring): Center => [Number(ring.getAttribute('cx')), Number(ring.getAttribute('cy'))])
      .sort(byPosition);
  const centersOf = (positions: readonly { string: number; fret: number }[], fretCount: number): Center[] =>
    positions
      .map(({ string, fret }): Center => [
        noteCenterX(fret, fretCount, BOARD_WIDTH),
        stringY(string, STRING_COUNT, BOARD_HEIGHT),
      ])
      .sort(byPosition);

  // First prompt: D major, root position, root on the A string fret 5 -> D (string 5, fret 5), F# (string 4, fret 4), A (string 3, fret 2).
  const FIRST_TRIAD = [
    { string: 1, fret: 5 },
    { string: 2, fret: 4 },
    { string: 3, fret: 2 },
  ];
  // Second prompt: D diminished, first inversion, root on the B string fret 3 -> F (string 4, fret 3), Ab (string 3, fret 1), D (string 2, fret 3).
  const SECOND_TRIAD = [
    { string: 2, fret: 3 },
    { string: 3, fret: 1 },
    { string: 4, fret: 3 },
  ];

  it('marks nothing before the answer is revealed', () => {
    const { container } = renderPanel();
    expect(container.querySelectorAll('.note-ring')).toHaveLength(0);
    expect(container.querySelector('.answer-mark')).toBeNull();
  });

  it('rings exactly the three notes of the triad and keeps every chord note drawn', () => {
    const { container, getByRole } = renderPanel();
    fireEvent.click(getByRole('button', { name: 'Mostrar respuesta' }));
    expect(ringCenters(container)).toEqual(centersOf(FIRST_TRIAD, 12));
    const ringed = [...container.querySelectorAll('.note-ring')].map((ring) => ring.parentElement?.textContent);
    expect(new Set(ringed)).toEqual(new Set(['D', 'F#', 'A']));
    expect(container.querySelectorAll('.note-dot').length).toBeGreaterThan(3);
    expect(dotLabels(container)).toEqual(new Set(['D', 'F#', 'A']));
    expect(dotLabels(container, '.note-dot.root text')).toEqual(new Set(['D']));
  });

  it('names the marked strings in the legend, lowest string first', () => {
    const { container, getByRole } = renderPanel();
    fireEvent.click(getByRole('button', { name: 'Mostrar respuesta' }));
    expect(text(container, '.practice-answer .answer-mark')).toBe(
      'Círculo rosa: la tríada pedida (cuerdas 5, 4 y 3).',
    );
  });

  it('marks the triad of the next prompt only after its own reveal', () => {
    const { container, getByRole } = renderPanel();
    fireEvent.click(getByRole('button', { name: 'Mostrar respuesta' }));
    fireEvent.click(getByRole('button', { name: 'Siguiente' }));
    expect(container.querySelectorAll('.note-ring')).toHaveLength(0);
    expect(container.querySelector('.answer-mark')).toBeNull();
    fireEvent.click(getByRole('button', { name: 'Mostrar respuesta' }));
    expect(ringCenters(container)).toEqual(centersOf(SECOND_TRIAD, 12));
    expect(text(container, '.answer-mark')).toBe('Círculo rosa: la tríada pedida (cuerdas 4, 3 y 2).');
  });

  it('marks the same notes whatever the label mode', () => {
    const { container, getByRole } = renderPanel(TWO_PROMPTS, 'intervals');
    fireEvent.click(getByRole('button', { name: 'Mostrar respuesta' }));
    expect(ringCenters(container)).toEqual(centersOf(FIRST_TRIAD, 12));
  });

  it('places the rings on the 24-fret board too', () => {
    const { container, getByRole } = render(
      <PracticePanel labelMode="names" fretCount={24} random={sequence(TWO_PROMPTS)} />,
    );
    fireEvent.click(getByRole('button', { name: 'Mostrar respuesta' }));
    expect(ringCenters(container)).toEqual(centersOf(FIRST_TRIAD, 24));
  });
});
