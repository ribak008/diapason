// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_SETTINGS, generatePrompt, triadVoicing } from '../core/practice';
import { recognitionSounds } from '../core/triadRecognition';
import { TriadRecognition } from './TriadRecognition';
import { INVERSION_NAMES, QUALITY_NAMES, capitalize } from './practiceText';

afterEach(cleanup);

const random = () => 0;
const prompt = generatePrompt(DEFAULT_SETTINGS, random);

const fakePlayer = () => ({ playChords: vi.fn(), stop: vi.fn(), dispose: vi.fn() });

const renderPanel = (player = fakePlayer()) => {
  const utils = render(
    <TriadRecognition labelMode="names" fretCount={12} random={random} createPlayer={() => player} />,
  );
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
    render(<TriadRecognition labelMode="names" fretCount={12} random={random} createPlayer={() => null} />);
    expect((screen.getByRole('radio', { name: 'Escuchar' }) as HTMLInputElement).disabled).toBe(true);
    expect((screen.getByRole('radio', { name: 'Ver y escuchar' }) as HTMLInputElement).disabled).toBe(true);
    expect((screen.getByRole('radio', { name: 'Ver' }) as HTMLInputElement).checked).toBe(true);
    expect(screen.getByText('El sonido no está disponible en este equipo.')).toBeTruthy();
  });

  it('disposes the player on unmount', () => {
    const { player, unmount } = renderPanel();
    unmount();
    expect(player.dispose).toHaveBeenCalled();
  });
});
