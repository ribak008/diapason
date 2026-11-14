// @vitest-environment jsdom
import { useState } from 'react';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_SETTINGS, generatePrompt, triadVoicing } from '../core/practice';
import { EMPTY_SCORE, recognitionSounds } from '../core/triadRecognition';
import type { RecognitionScore } from '../core/triadRecognition';
import { TriadRecognition } from './TriadRecognition';
import type { RecognitionMode, TriadRecognitionProps } from './TriadRecognition';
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

describe('TriadRecognition', () => {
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
});
