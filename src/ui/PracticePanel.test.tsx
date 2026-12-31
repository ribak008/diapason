// @vitest-environment jsdom
import { cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { PracticePanel } from './PracticePanel';
import { mouseClick } from '../test/mouseClick';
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

const renderPanel = (values: readonly number[] = TWO_PROMPTS, labelMode: 'names' | 'degrees' | 'intervals' = 'names') =>
  render(<PracticePanel labelMode={labelMode} fretCount={12} random={sequence(values)} />);

const text = (container: HTMLElement, selector: string) => container.querySelector(selector)?.textContent;
const dotLabels = (container: HTMLElement, selector = '.note-dot text') =>
  new Set([...container.querySelectorAll(selector)].map((t) => t.textContent));

describe('PracticePanel', () => {
  it('shows the prompt', () => {
    const { container } = renderPanel();
    expect(text(container, '.practice-title')).toBe('Cuerda 5, nota D');
    expect(text(container, '.practice-body')).toBe('Acorde mayor, posición fundamental');
    expect(text(container, '.practice-score')).toBe('Aciertos: 0 de 0');
  });

  it('wraps the requested note and the chord quality in highlight spans', () => {
    const { container } = renderPanel();
    expect(text(container, '.practice-title .hl-note')).toBe('D');
    expect(text(container, '.practice-body .hl-quality')).toBe('mayor');
    expect(text(container, '.practice-title')).toBe('Cuerda 5, nota D');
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

  it('moves to the next prompt, hides the answer again and describes the inversion bass', () => {
    const { container, getByRole } = renderPanel();
    fireEvent.click(getByRole('button', { name: 'Mostrar respuesta' }));
    fireEvent.click(getByRole('button', { name: 'Siguiente' }));
    expect(text(container, '.practice-title')).toBe('Cuerda 2, nota D');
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
    expect(text(container, '.practice-title')).toBe('Cuerda 5, nota D');
    fireEvent.click(getByRole('button', { name: 'Siguiente' }));
    expect(text(container, '.practice-title')).toBe('Cuerda 3, nota Db');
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

describe('PracticePanel click answers', () => {
  type Panel = ReturnType<typeof renderPanel>;
  const OPEN_NOTES = ['E', 'A', 'D', 'G', 'B', 'E'];
  /** The accessible name of a fretboard hit target, from core positions. */
  const hitName = ({ string, fret }: { string: number; fret: number }) =>
    `Cuerda ${6 - string} (${OPEN_NOTES[string]}), ${fret === 0 ? 'al aire' : `traste ${fret}`}`;
  const click = (panel: Panel, positions: readonly { string: number; fret: number }[]) => {
    for (const position of positions) fireEvent.click(panel.getByLabelText(hitName(position)));
  };
  const press = (panel: Panel, name: string) => fireEvent.click(panel.getByRole('button', { name }));
  const isDisabled = (panel: Panel, name: string) =>
    (panel.getByRole('button', { name }) as HTMLButtonElement).disabled;
  const status = (panel: Panel) => text(panel.container, '[role="status"]');
  const score = (panel: Panel) => text(panel.container, '.practice-score');
  const dots = (panel: Panel) => panel.container.querySelectorAll('.note-dot');
  const hits = (panel: Panel) => panel.container.querySelectorAll('.fretboard .hit');

  const INSTRUCTION = 'Marca en el diapasón las tres notas de la tríada y pulsa «Comprobar».';
  const INCORRECT = 'Incorrecto. Corrige las notas y vuelve a comprobar, o pulsa «Mostrar respuesta».';
  // First prompt, D major root position: D (string 5, fret 5), F# (string 4, fret 4), A (string 3, fret 2).
  const WRONG_TRIAD = [
    { string: 1, fret: 5 },
    { string: 2, fret: 4 },
    { string: 3, fret: 3 }, // A# instead of A
  ];

  it('asks for the three notes before the first click and offers every position of the board', () => {
    const panel = renderPanel();
    expect(status(panel)).toBe(INSTRUCTION);
    expect(isDisabled(panel, 'Comprobar')).toBe(true);
    expect(dots(panel)).toHaveLength(0);
    expect(hits(panel)).toHaveLength(6 * 13); // six strings, the open position and 12 frets
    expect(panel.queryByRole('button', { name: 'Acerté' })).toBeNull();
    expect(panel.queryByRole('button', { name: 'Fallé' })).toBeNull();
  });

  it('marks a clicked note with a plain dot and unmarks it with a second click', () => {
    const panel = renderPanel();
    click(panel, [{ string: 1, fret: 5 }]);
    expect(dots(panel)).toHaveLength(1);
    expect(panel.container.querySelector('.note-dot')?.getAttribute('class')).toBe('note-dot other');
    expect(text(panel.container, '.note-dot text')).toBe('');
    click(panel, [{ string: 1, fret: 5 }]);
    expect(dots(panel)).toHaveLength(0);
  });

  it('draws the marked notes without a label whatever the label mode', () => {
    for (const mode of ['names', 'degrees', 'intervals'] as const) {
      const panel = renderPanel(TWO_PROMPTS, mode);
      click(panel, FIRST_TRIAD);
      expect(dotLabels(panel.container), mode).toEqual(new Set(['']));
      expect(dots(panel), mode).toHaveLength(3);
      cleanup();
    }
  });

  it('ignores a fourth click and enables "Comprobar" only with exactly three notes', () => {
    const panel = renderPanel();
    expect(isDisabled(panel, 'Comprobar')).toBe(true);
    click(panel, FIRST_TRIAD.slice(0, 2));
    expect(isDisabled(panel, 'Comprobar')).toBe(true);
    click(panel, FIRST_TRIAD.slice(2));
    expect(isDisabled(panel, 'Comprobar')).toBe(false);
    click(panel, [{ string: 4, fret: 7 }]);
    expect(dots(panel)).toHaveLength(3);
    expect(isDisabled(panel, 'Comprobar')).toBe(false);
    click(panel, FIRST_TRIAD.slice(0, 1));
    expect(dots(panel)).toHaveLength(2);
    expect(isDisabled(panel, 'Comprobar')).toBe(true);
  });

  it('says "Correcto." for the right notes in any order, then locks clicking and checking until "Siguiente"', () => {
    const panel = renderPanel();
    click(panel, [...FIRST_TRIAD].reverse());
    press(panel, 'Comprobar');
    expect(status(panel)).toBe('Correcto.');
    expect(score(panel)).toBe('Aciertos: 1 de 1');
    expect(isDisabled(panel, 'Comprobar')).toBe(true);
    expect(hits(panel)).toHaveLength(0);
    expect(dots(panel)).toHaveLength(3);
    expect(panel.container.querySelector('.practice-answer')).toBeNull();
    press(panel, 'Siguiente');
    expect(status(panel)).toBe(INSTRUCTION);
    expect(dots(panel)).toHaveLength(0);
    expect(hits(panel)).toHaveLength(6 * 13);
    expect(isDisabled(panel, 'Comprobar')).toBe(true);
  });

  it('says "Incorrecto" for wrong notes, lets the owner correct them, and counts only the first check', () => {
    const panel = renderPanel();
    click(panel, WRONG_TRIAD);
    press(panel, 'Comprobar');
    expect(status(panel)).toBe(INCORRECT);
    expect(score(panel)).toBe('Aciertos: 0 de 1');
    expect(hits(panel)).toHaveLength(6 * 13);
    expect(isDisabled(panel, 'Comprobar')).toBe(false);
    click(panel, [{ string: 3, fret: 3 }]); // unmark the wrong note: the old result no longer applies
    expect(status(panel)).toBe(INSTRUCTION);
    click(panel, [{ string: 3, fret: 2 }]);
    press(panel, 'Comprobar');
    expect(status(panel)).toBe('Correcto.');
    expect(score(panel)).toBe('Aciertos: 0 de 1');
  });

  it('does not change the result when a fourth click is ignored', () => {
    const panel = renderPanel();
    click(panel, WRONG_TRIAD);
    press(panel, 'Comprobar');
    click(panel, [{ string: 4, fret: 7 }]);
    expect(status(panel)).toBe(INCORRECT);
  });

  it('counts a repeated wrong check once, and the next prompt separately', () => {
    const panel = renderPanel();
    click(panel, WRONG_TRIAD);
    press(panel, 'Comprobar');
    press(panel, 'Comprobar');
    expect(score(panel)).toBe('Aciertos: 0 de 1');
    press(panel, 'Siguiente');
    expect(text(panel.container, '.practice-title')).toBe('Cuerda 2, nota D');
    click(panel, SECOND_TRIAD);
    press(panel, 'Comprobar');
    expect(score(panel)).toBe('Aciertos: 1 de 2');
  });

  it('counts "Mostrar respuesta" before any check as a miss, and nothing more after a check', () => {
    const revealFirst = renderPanel();
    press(revealFirst, 'Mostrar respuesta');
    expect(score(revealFirst)).toBe('Aciertos: 0 de 1');
    expect(isDisabled(revealFirst, 'Comprobar')).toBe(true);
    expect(hits(revealFirst)).toHaveLength(0);
    press(revealFirst, 'Siguiente');
    click(revealFirst, SECOND_TRIAD);
    press(revealFirst, 'Comprobar');
    expect(score(revealFirst)).toBe('Aciertos: 1 de 2');
    press(revealFirst, 'Mostrar respuesta');
    expect(score(revealFirst)).toBe('Aciertos: 1 de 2');
    cleanup();

    const checkFirst = renderPanel();
    click(checkFirst, WRONG_TRIAD);
    press(checkFirst, 'Comprobar');
    press(checkFirst, 'Mostrar respuesta');
    expect(score(checkFirst)).toBe('Aciertos: 0 de 1');
  });

  it('clears the marked notes on "Mostrar respuesta" and draws the answer in their place', () => {
    const panel = renderPanel();
    click(panel, WRONG_TRIAD.slice(0, 2));
    press(panel, 'Mostrar respuesta');
    expect(dotLabels(panel.container)).toEqual(new Set(['D', 'F#', 'A']));
    expect(panel.container.querySelectorAll('.note-ring')).toHaveLength(3);
    expect(status(panel)).toBe('');
    expect(text(panel.container, '.answer-name')).toBe('D');
    press(panel, 'Siguiente');
    expect(dots(panel)).toHaveLength(0);
    expect(status(panel)).toBe(INSTRUCTION);
  });

  it('keeps "Correcto." and the score when the answer is revealed after a hit', () => {
    const panel = renderPanel();
    click(panel, FIRST_TRIAD);
    press(panel, 'Comprobar');
    press(panel, 'Mostrar respuesta');
    expect(status(panel)).toBe('Correcto.');
    expect(score(panel)).toBe('Aciertos: 1 de 1');
    expect(panel.container.querySelectorAll('.note-ring')).toHaveLength(3);
  });

  it('clears the notes and the result on "Siguiente" after a miss', () => {
    const panel = renderPanel();
    click(panel, WRONG_TRIAD);
    press(panel, 'Comprobar');
    press(panel, 'Siguiente');
    expect(status(panel)).toBe(INSTRUCTION);
    expect(dots(panel)).toHaveLength(0);
  });

  it('accepts an open string clicked in the open column', () => {
    // String 6 (E), fret 3 = G, major, root position: G B D with the D string open.
    const panel = renderPanel([0, 0.25, 0, 0]);
    expect(text(panel.container, '.practice-title')).toBe('Cuerda 6, nota G');
    click(panel, [
      { string: 0, fret: 3 },
      { string: 1, fret: 2 },
      { string: 2, fret: 0 },
    ]);
    const open = [...panel.container.querySelectorAll('.note-dot circle')].map((circle) =>
      Number(circle.getAttribute('cx')),
    );
    expect(open).toContain(noteCenterX(0, 12, 1000));
    press(panel, 'Comprobar');
    expect(status(panel)).toBe('Correcto.');
  });

  it('checks against the fret count of the board: the octave copy is right on 24 frets only', () => {
    const OCTAVE = [
      { string: 1, fret: 17 },
      { string: 2, fret: 16 },
      { string: 3, fret: 14 },
    ];
    const wide = render(<PracticePanel labelMode="names" fretCount={24} random={sequence(TWO_PROMPTS)} />);
    click(wide, OCTAVE);
    press(wide, 'Comprobar');
    expect(status(wide)).toBe('Correcto.');
    cleanup();
    const narrow = renderPanel();
    expect(narrow.queryByLabelText(hitName(OCTAVE[0] as { string: number; fret: number }))).toBeNull();
  });

  it('hides the notes beyond the visible frets when the board shrinks and drops them on the next click', () => {
    const wide = render(<PracticePanel labelMode="names" fretCount={24} random={sequence(TWO_PROMPTS)} />);
    click(wide, [
      { string: 1, fret: 5 },
      { string: 2, fret: 16 },
      { string: 3, fret: 14 },
    ]);
    expect(isDisabled(wide, 'Comprobar')).toBe(false);
    wide.rerender(<PracticePanel labelMode="names" fretCount={12} random={sequence(TWO_PROMPTS)} />);
    expect(dots(wide)).toHaveLength(1);
    expect(isDisabled(wide, 'Comprobar')).toBe(true);
    click(wide, [{ string: 2, fret: 4 }]);
    click(wide, [{ string: 3, fret: 2 }]);
    press(wide, 'Comprobar');
    expect(status(wide)).toBe('Correcto.');
  });

  describe('when a shrinking board hides marked notes after a check', () => {
    const WIDE_WRONG = [
      { string: 1, fret: 5 },
      { string: 2, fret: 16 },
      { string: 3, fret: 15 }, // A# instead of A
    ];
    const setup = () => {
      const panel = render(<PracticePanel labelMode="names" fretCount={24} random={sequence(TWO_PROMPTS)} />);
      click(panel, WIDE_WRONG);
      press(panel, 'Comprobar');
      return panel;
    };
    const resize = (panel: Panel, fretCount: 12 | 24) =>
      panel.rerender(<PracticePanel labelMode="names" fretCount={fretCount} random={sequence(TWO_PROMPTS)} />);

    it('returns to the instruction and matches "Comprobar" to the visible notes', () => {
      const panel = setup();
      expect(status(panel)).toBe(INCORRECT);
      resize(panel, 12);
      expect(dots(panel)).toHaveLength(1);
      expect(status(panel)).toBe(INSTRUCTION);
      expect(isDisabled(panel, 'Comprobar')).toBe(true);
    });

    it('does not bring the hidden notes back when the board grows again', () => {
      const panel = setup();
      resize(panel, 12);
      resize(panel, 24);
      expect(dots(panel)).toHaveLength(1);
      expect(status(panel)).toBe(INSTRUCTION);
      expect(isDisabled(panel, 'Comprobar')).toBe(true);
    });

    it('leaves the score unchanged', () => {
      const panel = setup();
      expect(score(panel)).toBe('Aciertos: 0 de 1');
      resize(panel, 12);
      expect(score(panel)).toBe('Aciertos: 0 de 1');
    });

    it('does not count a correct answer twice after its hidden notes unlock the board', () => {
      const panel = render(<PracticePanel labelMode="names" fretCount={24} random={sequence(TWO_PROMPTS)} />);
      click(panel, [
        { string: 1, fret: 17 },
        { string: 2, fret: 16 },
        { string: 3, fret: 14 },
      ]);
      press(panel, 'Comprobar');
      expect(score(panel)).toBe('Aciertos: 1 de 1');
      resize(panel, 12);
      expect(status(panel)).toBe(INSTRUCTION);
      click(panel, [{ string: 1, fret: 5 }, { string: 2, fret: 4 }, { string: 3, fret: 3 }]);
      press(panel, 'Comprobar');
      expect(score(panel)).toBe('Aciertos: 1 de 1');
    });
  });

  describe('shared practice layout', () => {
    const streak = (panel: Panel) => text(panel.container, '.streak');
    const keyDown = (key: string) => fireEvent.keyDown(document.body, { key });

    it('shows the tab title and score in the header', () => {
      const panel = renderPanel();
      expect(text(panel.container, '.practice-header h2')).toBe('Marcar tríadas');
      expect(text(panel.container, '.practice-header .practice-score')).toBe('Aciertos: 0 de 0');
      expect(streak(panel)).toBe('Racha: 0');
    });

    it('the status line is a banner with the outcome tone', () => {
      const panel = renderPanel();
      const banner = () => panel.container.querySelector('[role="status"]') as HTMLElement;
      expect(panel.container.querySelectorAll('[role="status"]')).toHaveLength(1);
      expect(banner().classList.contains('practice-status')).toBe(true);
      expect(banner().classList.contains('feedback-neutral')).toBe(true);
      click(panel, WRONG_TRIAD);
      press(panel, 'Comprobar');
      expect(banner().classList.contains('feedback-incorrect')).toBe(true);
      click(panel, [{ string: 3, fret: 3 }]);
      click(panel, [{ string: 3, fret: 2 }]);
      press(panel, 'Comprobar');
      expect(banner().classList.contains('feedback-correct')).toBe(true);
      press(panel, 'Siguiente');
      press(panel, 'Mostrar respuesta');
      expect(banner().classList.contains('feedback-neutral')).toBe(true);
    });

    it('a counted right check grows the streak and a reveal resets it', () => {
      const panel = renderPanel();
      click(panel, FIRST_TRIAD);
      press(panel, 'Comprobar');
      expect(streak(panel)).toBe('Racha: 1');
      press(panel, 'Siguiente');
      press(panel, 'Mostrar respuesta');
      expect(streak(panel)).toBe('Racha: 0');
    });

    it('a second check of the same round does not change the streak', () => {
      const panel = renderPanel();
      click(panel, WRONG_TRIAD);
      press(panel, 'Comprobar');
      expect(streak(panel)).toBe('Racha: 0');
      click(panel, [{ string: 3, fret: 3 }]);
      click(panel, [{ string: 3, fret: 2 }]);
      press(panel, 'Comprobar');
      expect(status(panel)).toBe('Correcto.');
      expect(streak(panel)).toBe('Racha: 0');
    });

    it('after real mouse clicks on the board, Enter on the focused element still checks', () => {
      const panel = renderPanel();
      for (const position of FIRST_TRIAD) mouseClick(panel.getByLabelText(hitName(position)));
      fireEvent.keyDown(document.activeElement ?? document.body, { key: 'Enter' });
      expect(status(panel)).toBe('Correcto.');
      expect(score(panel)).toBe('Aciertos: 1 de 1');
    });

    it('keeps the live region mounted but visually empty after "Mostrar respuesta"', () => {
      const panel = renderPanel();
      press(panel, 'Mostrar respuesta');
      const banner = panel.container.querySelector('[role="status"]') as HTMLElement;
      expect(banner).toBeTruthy();
      expect(banner.textContent).toBe('');
      expect(banner.childNodes).toHaveLength(0);
    });

    it('Enter checks and ArrowRight moves on', () => {
      const panel = renderPanel();
      keyDown('Enter');
      expect(status(panel)).toBe(INSTRUCTION);
      click(panel, FIRST_TRIAD);
      keyDown('Enter');
      expect(status(panel)).toBe('Correcto.');
      expect(score(panel)).toBe('Aciertos: 1 de 1');
      keyDown('ArrowRight');
      expect(text(panel.container, '.practice-title')).toBe('Cuerda 2, nota D');
      expect(status(panel)).toBe(INSTRUCTION);
    });
  });

  it('styles Comprobar as the primary action', () => {
    const { getByRole } = renderPanel();
    expect(getByRole('button', { name: 'Comprobar' }).classList.contains('btn-primary')).toBe(true);
  });
});

describe('PracticePanel open triads', () => {
  type Panel = ReturnType<typeof renderPanel>;
  const box = (panel: Panel, name: string) => panel.getByLabelText(name) as HTMLInputElement;
  const press = (panel: Panel, name: string) => fireEvent.click(panel.getByRole('button', { name }));
  const status = (panel: Panel) => text(panel.container, '[role="status"]');
  const layoutLine = (panel: Panel) => text(panel.container, '.practice-layout');
  const markNotes = (panel: Panel, names: readonly string[]) => {
    for (const name of names) fireEvent.click(panel.getByLabelText(name));
  };
  /** Only open triads, always drawing the first option: E major, root position, on strings 6-5-3 (frets 0, 2 and 1). */
  const openPanel = () => {
    const panel = renderPanel([0]);
    fireEvent.click(box(panel, 'Abiertas'));
    fireEvent.click(box(panel, 'Cerradas'));
    press(panel, 'Siguiente');
    return panel;
  };
  const OPEN_E = ['Cuerda 6 (E), al aire', 'Cuerda 5 (A), traste 2', 'Cuerda 3 (G), traste 1'];

  it('starts with closed triads only: no open sets and no layout line', () => {
    const panel = renderPanel();
    expect(box(panel, 'Cerradas').checked).toBe(true);
    expect(box(panel, 'Abiertas').checked).toBe(false);
    expect(panel.queryByRole('group', { name: 'Grupo de cuerdas (abiertas)' })).toBeNull();
    expect(panel.container.querySelector('.practice-layout')).toBeNull();
  });

  it('never lets both layouts be off', () => {
    const panel = renderPanel();
    fireEvent.click(box(panel, 'Cerradas'));
    expect(box(panel, 'Cerradas').checked).toBe(true);
  });

  it('shows the string sets of the enabled layouts and remembers the choices of a hidden group', () => {
    const panel = renderPanel();
    fireEvent.click(box(panel, 'Cuerdas 6-5-4'));
    fireEvent.click(box(panel, 'Abiertas'));
    const open = panel.getByRole('group', { name: 'Grupo de cuerdas (abiertas)' });
    expect(open.querySelectorAll('input:checked')).toHaveLength(8);
    fireEvent.click(box(panel, 'Cuerdas 5-4-2'));
    fireEvent.click(box(panel, 'Cerradas'));
    expect(panel.queryByRole('group', { name: 'Grupo de cuerdas' })).toBeNull();
    fireEvent.click(box(panel, 'Cerradas'));
    expect(box(panel, 'Cuerdas 6-5-4').checked).toBe(false);
    fireEvent.click(box(panel, 'Abiertas'));
    fireEvent.click(box(panel, 'Abiertas'));
    expect(box(panel, 'Cuerdas 5-4-2').checked).toBe(false);
    expect(box(panel, 'Cuerdas 5-3-2').checked).toBe(true);
  });

  it('names the strings of an open prompt and accepts its three notes, unlabelled before checking', () => {
    const panel = openPanel();
    expect(text(panel.container, '.practice-title')).toBe('Cuerda 6, nota E');
    expect(text(panel.container, '.practice-body')).toBe('Acorde mayor, posición fundamental');
    expect(layoutLine(panel)).toBe('Tríada abierta en las cuerdas 6-5-3');
    markNotes(panel, OPEN_E);
    expect(dotLabels(panel.container)).toEqual(new Set(['']));
    expect(panel.container.querySelectorAll('.note-dot.root')).toHaveLength(0);
    press(panel, 'Comprobar');
    expect(status(panel)).toBe('Correcto.');
    expect(text(panel.container, '.practice-score')).toBe('Aciertos: 1 de 1');
  });

  it('rejects the closed triad for an open prompt', () => {
    const panel = openPanel();
    // E G# B on strings 6-5-4, twelve frets up: a right closed answer on the wrong strings.
    markNotes(panel, ['Cuerda 6 (E), traste 12', 'Cuerda 5 (A), traste 11', 'Cuerda 4 (D), traste 9']);
    press(panel, 'Comprobar');
    expect(status(panel)).toMatch(/^Incorrecto\./);
  });

  it('rings the open triad on reveal and names its strings', () => {
    const panel = openPanel();
    press(panel, 'Mostrar respuesta');
    expect(panel.container.querySelectorAll('.note-ring')).toHaveLength(3);
    expect(text(panel.container, '.answer-mark')).toBe('Círculo rosa: la tríada pedida (cuerdas 6, 5 y 3).');
  });

  it('says that a prompt is closed only when it was drawn with both layouts on', () => {
    const panel = renderPanel([0]);
    fireEvent.click(box(panel, 'Abiertas'));
    expect(panel.container.querySelector('.practice-layout')).toBeNull();
    press(panel, 'Siguiente');
    expect(layoutLine(panel)).toBe('Tríada cerrada en cuerdas seguidas');
    fireEvent.click(box(panel, 'Abiertas'));
    expect(layoutLine(panel)).toBe('Tríada cerrada en cuerdas seguidas');
    press(panel, 'Siguiente');
    expect(panel.container.querySelector('.practice-layout')).toBeNull();
  });

  it('stops "Siguiente" and explains why when no triad fits the settings', () => {
    const panel = openPanel();
    const sets = ['6-5-3', '6-4-3', '6-4-2', '5-4-2', '5-3-1', '4-3-1', '4-2-1'].map((set) => `Cuerdas ${set}`);
    for (const name of ['Mayor', 'Menor', 'Disminuido', 'Aumentado', 'Primera inversión', 'Segunda inversión', ...sets]) {
      fireEvent.click(box(panel, name));
    }
    const next = panel.getByRole('button', { name: 'Siguiente' }) as HTMLButtonElement;
    const message =
      'Con estos ajustes no hay ninguna tríada posible. Activa otro tipo de acorde, inversión o grupo de cuerdas.';
    expect(next.disabled).toBe(true);
    expect(panel.queryByText(message)).not.toBeNull();
    const title = text(panel.container, '.practice-title');
    fireEvent.keyDown(document.body, { key: 'ArrowRight' });
    expect(text(panel.container, '.practice-title')).toBe(title);
    fireEvent.click(box(panel, 'Mayor'));
    expect(next.disabled).toBe(false);
    expect(panel.queryByText(message)).toBeNull();
    fireEvent.click(next);
    expect(layoutLine(panel)).toBe('Tríada abierta en las cuerdas 5-3-2');
  });
});
