// @vitest-environment jsdom
import { useState } from 'react';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_SETTINGS, generatePrompt, triadVoicing } from '../core/practice';
import { EMPTY_SCORE, recognitionSounds } from '../core/triadRecognition';
import type { RecognitionScore } from '../core/triadRecognition';
import { TriadRecognition } from './TriadRecognition';
import type { RecognitionMode, TriadRecognitionProps } from './TriadRecognition';
import { mouseClick } from '../test/mouseClick';
import { INVERSION_NAMES, QUALITY_NAMES, capitalize } from './practiceText';

afterEach(cleanup);

const random = () => 0;
const prompt = generatePrompt(DEFAULT_SETTINGS, random);

const fakePlayer = () => ({ playChords: vi.fn(), stop: vi.fn(), dispose: vi.fn() });

/** Holds the state that App owns, so the panel can be exercised on its own. */
function Harness(props: Pick<TriadRecognitionProps, 'createPlayer'> & Partial<TriadRecognitionProps>) {
  const [mode, setMode] = useState<RecognitionMode>('both');
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [score, setScore] = useState<RecognitionScore>(EMPTY_SCORE);
  const [streak, setStreak] = useState(0);
  return (
    <TriadRecognition
      labelMode="names"
      fretCount={12}
      random={random}
      mode={mode}
      onModeChange={setMode}
      settings={settings}
      onSettingsChange={setSettings}
      score={score}
      onScoreChange={setScore}
      streak={streak}
      onStreakChange={setStreak}
      {...props}
    />
  );
}

const renderPanel = (player = fakePlayer(), props: Partial<TriadRecognitionProps> = {}) => {
  const utils = render(<Harness createPlayer={() => player} {...props} />);
  return { ...utils, player };
};

const typeButton = (name: string) => within(screen.getByRole('group', { name: 'Tipo' })).getByRole('button', { name });
const inversionButton = (name: string) =>
  within(screen.getByRole('group', { name: 'Inversión' })).getByRole('button', { name });

const rightType = () => capitalize(QUALITY_NAMES[prompt.quality]);
const rightInversion = () => capitalize(INVERSION_NAMES[prompt.inversion]);
const wrongInversion = () => capitalize(INVERSION_NAMES[prompt.inversion === 'root' ? 'first' : 'root']);

const answer = (type: string, inversion: string) => {
  fireEvent.click(typeButton(type));
  fireEvent.click(inversionButton(inversion));
  fireEvent.click(screen.getByRole('button', { name: 'Comprobar' }));
};

const dots = (container: HTMLElement) => [...container.querySelectorAll('.note-dot')];

/** Shortcuts are dispatched on the body so no focused control swallows them. */
const press = (key: string) => fireEvent.keyDown(document.body, { key });
const pressed = (button: HTMLElement) => button.getAttribute('aria-pressed') === 'true';

describe('TriadRecognition', () => {
  it.each([
    ['radio', () => screen.getByRole('radio', { name: 'Ver' })],
    ['label', () => screen.getByText('Ver').closest('label') as HTMLElement],
  ])('a real mouse click on the "Ver" %s keeps focus off it, selects the mode and Enter still checks', (_name, target) => {
    renderPanel();
    expect(fireEvent.mouseDown(target())).toBe(false);
    mouseClick(target());
    const radio = screen.getByRole('radio', { name: 'Ver' }) as HTMLInputElement;
    expect(radio.checked).toBe(true);
    expect(document.activeElement).not.toBe(radio);
    fireEvent.click(typeButton(rightType()));
    fireEvent.click(inversionButton(rightInversion()));
    fireEvent.keyDown(document.activeElement ?? document.body, { key: 'Enter' });
    expect(screen.getByRole('status').textContent).toContain('Correcto');
  });

  it('after real mouse clicks on the pills, Enter on the focused element still checks', () => {
    renderPanel();
    mouseClick(typeButton(rightType()));
    mouseClick(inversionButton(rightInversion()));
    expect(document.activeElement).not.toBe(typeButton(rightType()));
    expect(document.activeElement).not.toBe(inversionButton(rightInversion()));
    fireEvent.keyDown(document.activeElement ?? document.body, { key: 'Enter' });
    expect(screen.getByRole('status').textContent).toContain('Correcto');
  });

  it('Enter still checks when label activation has focused the "Ver" radio input', () => {
    renderPanel();
    const radio = screen.getByRole('radio', { name: 'Ver' }) as HTMLInputElement;
    fireEvent.click(radio);
    radio.focus();
    mouseClick(typeButton(rightType()));
    mouseClick(inversionButton(rightInversion()));
    expect(document.activeElement).toBe(radio);
    fireEvent.keyDown(document.activeElement ?? document.body, { key: 'Enter' });
    expect(screen.getByRole('status').textContent).toContain('Correcto');
  });

  it('does not swallow Space in "Ver" mode', () => {
    renderPanel();
    fireEvent.click(screen.getByRole('radio', { name: 'Ver' }));
    // fireEvent returns false when the default action was prevented.
    expect(fireEvent.keyDown(document.body, { key: ' ' })).toBe(true);
  });

  it('starts in "Ver y escuchar", draws three unlabeled non-root dots and plays the sound once', () => {
    const { container, player } = renderPanel();
    expect((screen.getByRole('radio', { name: 'Ver y escuchar' }) as HTMLInputElement).checked).toBe(true);
    const found = dots(container);
    expect(found).toHaveLength(3);
    for (const dot of found) {
      expect(dot.classList.contains('root')).toBe(false);
      expect(dot.querySelector('text')?.textContent ?? '').toBe('');
    }
    expect(player.playChords).toHaveBeenCalledTimes(1);
    expect(player.playChords.mock.calls[0]?.[0]).toHaveLength(4);
  });

  it('"Escuchar" draws nothing until checking', () => {
    const { container } = renderPanel();
    fireEvent.click(screen.getByRole('radio', { name: 'Escuchar' }));
    expect(dots(container)).toHaveLength(0);
    const again = generatePrompt(DEFAULT_SETTINGS, random, prompt);
    answer(capitalize(QUALITY_NAMES[again.quality]), capitalize(INVERSION_NAMES[again.inversion]));
    expect(dots(container)).toHaveLength(3);
  });

  it('"Ver" plays nothing and has no replay button', () => {
    const { player } = renderPanel();
    expect(player.playChords).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole('radio', { name: 'Ver' }));
    expect(player.playChords).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('button', { name: 'Escuchar de nuevo' })).toBeNull();
  });

  it('"Escuchar de nuevo" replays the same sound', () => {
    const { player } = renderPanel();
    fireEvent.click(screen.getByRole('button', { name: 'Escuchar de nuevo' }));
    expect(player.playChords).toHaveBeenCalledTimes(2);
    expect(player.playChords.mock.calls[1]?.[0]).toEqual(player.playChords.mock.calls[0]?.[0]);
    expect(player.playChords.mock.calls[0]?.[0]).toEqual(recognitionSounds(triadVoicing(prompt) ?? []));
  });

  it('"Comprobar" is disabled until a type and an inversion are chosen', () => {
    renderPanel();
    const check = screen.getByRole('button', { name: 'Comprobar' }) as HTMLButtonElement;
    expect(check.disabled).toBe(true);
    fireEvent.click(typeButton(rightType()));
    expect(check.disabled).toBe(true);
    fireEvent.click(inversionButton(rightInversion()));
    expect(check.disabled).toBe(false);
  });

  it('a fully right answer says ¡Correcto! and scores 1 de 1', () => {
    renderPanel();
    answer(rightType(), rightInversion());
    expect(
      screen.getByText(
        `¡Correcto! Es ${prompt.note} ${QUALITY_NAMES[prompt.quality]}, ${INVERSION_NAMES[prompt.inversion]}.`,
      ),
    ).toBeTruthy();
    expect(screen.getByText('Aciertos: 1 de 1')).toBeTruthy();
  });

  it('a half right answer names which part failed and scores 0 de 1', () => {
    const { container } = renderPanel();
    answer(rightType(), wrongInversion());
    const feedback = container.querySelector('.recognition-feedback')?.textContent ?? '';
    expect(feedback).toContain('Tipo: correcto.');
    expect(feedback).toContain('Inversión: incorrecta.');
    expect(feedback).toContain(
      `Es ${prompt.note} ${QUALITY_NAMES[prompt.quality]}, ${INVERSION_NAMES[prompt.inversion]}.`,
    );
    expect(screen.getByText('Aciertos: 0 de 1')).toBeTruthy();
  });

  it('accepts any inversion of an augmented triad and explains why', () => {
    const augSettings = { ...DEFAULT_SETTINGS, qualities: ['aug'] as const };
    const augPrompt = generatePrompt(augSettings, random);
    const other = capitalize(INVERSION_NAMES[augPrompt.inversion === 'root' ? 'second' : 'root']);
    const { container } = renderPanel(fakePlayer(), { settings: augSettings });
    answer(capitalize(QUALITY_NAMES.aug), other);
    const feedback = container.querySelector('.recognition-feedback')?.textContent ?? '';
    expect(feedback).toContain('¡Correcto!');
    expect(feedback).toContain('Las tríadas aumentadas son simétricas');
    expect(screen.getByText('Aciertos: 1 de 1')).toBeTruthy();
  });

  it('answer buttons lock after checking', () => {
    renderPanel();
    answer(rightType(), rightInversion());
    const groups = ['Tipo', 'Inversión'].flatMap((name) =>
      within(screen.getByRole('group', { name })).getAllByRole('button'),
    );
    for (const button of [...groups, screen.getByRole('button', { name: 'Comprobar' })]) {
      expect((button as HTMLButtonElement).disabled).toBe(true);
    }
  });

  it('"Siguiente" starts a new round and keeps the score', () => {
    const { container } = renderPanel();
    answer(rightType(), rightInversion());
    fireEvent.click(screen.getByRole('button', { name: 'Siguiente' }));
    expect(screen.getByText('Aciertos: 1 de 1')).toBeTruthy();
    expect(container.querySelector('.recognition-feedback')).toBeNull();
    expect((screen.getByRole('button', { name: 'Comprobar' }) as HTMLButtonElement).disabled).toBe(true);
    expect(dots(container)).toHaveLength(3);
  });

  it('"Reiniciar" resets the score to 0 de 0', () => {
    renderPanel();
    answer(rightType(), rightInversion());
    fireEvent.click(screen.getByRole('button', { name: 'Reiniciar' }));
    expect(screen.getByText('Aciertos: 0 de 0')).toBeTruthy();
  });

  it('type buttons follow the quality filter and the last quality cannot be unchecked', () => {
    renderPanel();
    for (const name of ['Mayor', 'Disminuido', 'Aumentado', capitalize(QUALITY_NAMES.majb5)]) {
      fireEvent.click(screen.getByRole('checkbox', { name }));
    }
    const buttons = within(screen.getByRole('group', { name: 'Tipo' })).getAllByRole('button');
    expect(buttons.map((b) => b.textContent)).toEqual(['Menor']);
    expect((screen.getByRole('checkbox', { name: 'Menor' }) as HTMLInputElement).disabled).toBe(true);
  });

  it('without Web Audio the sound modes are disabled', () => {
    render(<Harness createPlayer={() => null} />);
    expect((screen.getByRole('radio', { name: 'Escuchar' }) as HTMLInputElement).disabled).toBe(true);
    expect((screen.getByRole('radio', { name: 'Ver y escuchar' }) as HTMLInputElement).disabled).toBe(true);
    expect((screen.getByRole('radio', { name: 'Ver' }) as HTMLInputElement).checked).toBe(true);
    expect(screen.getByText('El sonido no está disponible en este equipo.')).toBeTruthy();
  });

  it('draws the mode from its props', () => {
    renderPanel(fakePlayer(), { mode: 'hear' });
    expect((screen.getByRole('radio', { name: 'Escuchar' }) as HTMLInputElement).checked).toBe(true);
  });

  it('reveals labeled dots with a single root-role dot after checking in "Ver y escuchar"', () => {
    const { container } = renderPanel();
    answer(rightType(), rightInversion());
    const found = dots(container);
    expect(found).toHaveLength(3);
    for (const dot of found) expect(dot.querySelector('text')?.textContent ?? '').not.toBe('');
    expect(found.filter((dot) => dot.classList.contains('root'))).toHaveLength(1);
  });

  it('the revealed labels follow the label mode', () => {
    const { container } = renderPanel(fakePlayer(), { labelMode: 'degrees' });
    answer(rightType(), rightInversion());
    const labels = dots(container).map((dot) => dot.querySelector('text')?.textContent);
    expect(labels).toContain('1');
  });

  it('stops the sound when a new round starts and when the mode changes', () => {
    const { player } = renderPanel();
    expect(player.stop).not.toHaveBeenCalled();
    answer(rightType(), rightInversion());
    fireEvent.click(screen.getByRole('button', { name: 'Siguiente' }));
    expect(player.stop).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole('radio', { name: 'Escuchar' }));
    expect(player.stop).toHaveBeenCalledTimes(2);
  });

  it('unchecking all but one string set disables the last one', () => {
    renderPanel();
    for (const name of ['Cuerdas 5-4-3', 'Cuerdas 4-3-2', 'Cuerdas 3-2-1']) {
      fireEvent.click(screen.getByRole('checkbox', { name }));
    }
    expect((screen.getByRole('checkbox', { name: 'Cuerdas 6-5-4' }) as HTMLInputElement).disabled).toBe(true);
    expect((screen.getByRole('checkbox', { name: 'Cuerdas 5-4-3' }) as HTMLInputElement).disabled).toBe(false);
  });

  it('keeps the no-audio note outside the mode radio group', () => {
    render(<Harness createPlayer={() => null} />);
    const note = screen.getByText('El sonido no está disponible en este equipo.');
    expect(note.closest('[role="radiogroup"]')).toBeNull();
  });

  it('disposes the player on unmount', () => {
    const { player, unmount } = renderPanel();
    unmount();
    expect(player.dispose).toHaveBeenCalled();
  });

  it('styles Comprobar as primary, Reiniciar as ghost and the answers as pills', () => {
    renderPanel();
    expect(screen.getByRole('button', { name: 'Comprobar' }).classList.contains('btn-primary')).toBe(true);
    expect(screen.getByRole('button', { name: 'Reiniciar' }).classList.contains('btn-ghost')).toBe(true);
    expect(typeButton(rightType()).classList.contains('pill')).toBe(true);
    expect(inversionButton(rightInversion()).classList.contains('pill')).toBe(true);
  });

  it('shows the tab title and score in the header', () => {
    renderPanel();
    expect(screen.getByRole('heading', { name: 'Reconocer tríadas' })).toBeTruthy();
    expect(screen.getByText('Aciertos: 0 de 0').closest('.practice-header')).toBeTruthy();
  });

  it('Reiniciar sits in the action row and resets score and streak', () => {
    renderPanel();
    const reset = screen.getByRole('button', { name: 'Reiniciar' });
    expect(reset.closest('.practice-score')).toBeNull();
    expect(reset.closest('.practice-actions')?.contains(screen.getByRole('button', { name: 'Comprobar' }))).toBe(true);
    answer(rightType(), rightInversion());
    expect(screen.getByText('Racha: 1')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Reiniciar' }));
    expect(screen.getByText('Aciertos: 0 de 0')).toBeTruthy();
    expect(screen.getByText('Racha: 0')).toBeTruthy();
  });

  it('a right answer shows a correct banner and grows the streak', () => {
    const { container } = renderPanel();
    answer(rightType(), rightInversion());
    expect(container.querySelector('.recognition-feedback')?.classList.contains('feedback-correct')).toBe(true);
    expect(screen.getByText('Racha: 1')).toBeTruthy();
  });

  it('a wrong answer shows an incorrect banner and resets the streak', () => {
    const { container } = renderPanel();
    answer(rightType(), rightInversion());
    fireEvent.click(screen.getByRole('button', { name: 'Siguiente' }));
    const next = generatePrompt(DEFAULT_SETTINGS, random, prompt);
    const wrongType = capitalize(QUALITY_NAMES[next.quality === 'maj' ? 'min' : 'maj']);
    answer(wrongType, capitalize(INVERSION_NAMES[next.inversion]));
    expect(container.querySelector('.recognition-feedback')?.classList.contains('feedback-incorrect')).toBe(true);
    expect(screen.getByText('Racha: 0')).toBeTruthy();
  });

  it('marks the chosen wrong pill and the right pill after checking', () => {
    renderPanel();
    answer(rightType(), wrongInversion());
    expect(inversionButton(wrongInversion()).classList.contains('is-wrong')).toBe(true);
    expect(inversionButton(rightInversion()).classList.contains('is-right')).toBe(true);
    expect(typeButton(rightType()).classList.contains('is-right')).toBe(true);
    const marked = within(screen.getByRole('group', { name: 'Tipo' }))
      .getAllByRole('button')
      .filter((b) => b.classList.contains('is-right') || b.classList.contains('is-wrong'));
    expect(marked).toEqual([typeButton(rightType())]);
  });

  it('marks only the chosen inversion as right for an augmented prompt', () => {
    const augSettings = { ...DEFAULT_SETTINGS, qualities: ['aug'] as const };
    const augPrompt = generatePrompt(augSettings, random);
    const other = capitalize(INVERSION_NAMES[augPrompt.inversion === 'root' ? 'second' : 'root']);
    renderPanel(fakePlayer(), { settings: augSettings });
    answer(capitalize(QUALITY_NAMES.aug), other);
    const inversions = within(screen.getByRole('group', { name: 'Inversión' })).getAllByRole('button');
    expect(inversions.filter((b) => b.classList.contains('is-right')).map((b) => b.textContent)).toEqual([other]);
    expect(inversions.some((b) => b.classList.contains('is-wrong'))).toBe(false);
  });

  it('keys choose type and inversion and Enter checks', () => {
    const { container } = renderPanel();
    press('2');
    expect(pressed(typeButton(capitalize(QUALITY_NAMES.min)))).toBe(true);
    press('w');
    expect(pressed(inversionButton(capitalize(INVERSION_NAMES.first)))).toBe(true);
    press('Enter');
    expect(container.querySelector('.recognition-feedback')).not.toBeNull();
    expect(container.querySelector('.practice-score')?.textContent).toMatch(/^Aciertos: [01] de 1$/);
  });

  it('shortcuts cannot change a checked answer', () => {
    renderPanel();
    answer(rightType(), rightInversion());
    press('1');
    press('q');
    press('e');
    expect(pressed(typeButton(rightType()))).toBe(true);
    expect(pressed(inversionButton(rightInversion()))).toBe(true);
    press('Enter');
    expect(screen.getByText('Aciertos: 1 de 1')).toBeTruthy();
  });

  it('Enter does nothing until type and inversion are chosen', () => {
    const { container } = renderPanel();
    press('Enter');
    press('1');
    press('Enter');
    expect(container.querySelector('.recognition-feedback')).toBeNull();
    expect(screen.getByText('Aciertos: 0 de 0')).toBeTruthy();
  });

  it('ArrowRight starts the next round only after checking', () => {
    const { container, player } = renderPanel();
    fireEvent.click(typeButton(rightType()));
    press('ArrowRight');
    expect(player.stop).not.toHaveBeenCalled();
    expect(pressed(typeButton(rightType()))).toBe(true);
    fireEvent.click(inversionButton(rightInversion()));
    fireEvent.click(screen.getByRole('button', { name: 'Comprobar' }));
    press('ArrowRight');
    expect(player.stop).toHaveBeenCalledTimes(1);
    expect(container.querySelector('.recognition-feedback')).toBeNull();
    expect(screen.getByText('Aciertos: 1 de 1')).toBeTruthy();
  });

  it('Space replays the sound', () => {
    const { player } = renderPanel();
    press(' ');
    expect(player.playChords).toHaveBeenCalledTimes(2);
    expect(player.playChords.mock.calls[1]?.[0]).toEqual(player.playChords.mock.calls[0]?.[0]);
    fireEvent.click(screen.getByRole('radio', { name: 'Ver' }));
    press(' ');
    expect(player.playChords).toHaveBeenCalledTimes(2);
  });

  it('announces each shortcut on its control and lists them in a hint', () => {
    const { container } = renderPanel();
    const types = within(screen.getByRole('group', { name: 'Tipo' })).getAllByRole('button');
    expect(types.map((b) => b.getAttribute('aria-keyshortcuts'))).toEqual(['1', '2', '3', '4', '5']);
    const inversions = within(screen.getByRole('group', { name: 'Inversión' })).getAllByRole('button');
    expect(inversions.map((b) => b.getAttribute('aria-keyshortcuts'))).toEqual(['Q', 'W', 'E']);
    expect(screen.getByRole('button', { name: 'Comprobar' }).getAttribute('aria-keyshortcuts')).toBe('Enter');
    expect(screen.getByRole('button', { name: 'Escuchar de nuevo' }).getAttribute('aria-keyshortcuts')).toBe('Space');
    answer(rightType(), rightInversion());
    expect(screen.getByRole('button', { name: 'Siguiente' }).getAttribute('aria-keyshortcuts')).toBe('ArrowRight');
    expect(container.querySelector('.shortcut-hint')?.textContent).toBe(
      'Atajos: 1–5 tipo · Q W E inversión · Enter comprueba · → siguiente · Espacio escucha.',
    );
  });
});
