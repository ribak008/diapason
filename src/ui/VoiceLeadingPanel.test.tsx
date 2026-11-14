// @vitest-environment jsdom
import { cleanup, fireEvent, render } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { DEFAULT_VOICE_LEADING_SETTINGS, type VoiceLeadingSettings } from '../core/progressions';
import { chordFrequencies, marksToPositions } from '../core/voiceLeading';
import {
  C_MAJOR_PROMPT_DRAWS,
  CORRECT_MARKS,
  type FakePlayer,
  WIDE_ONLY_PROMPT_DRAWS,
  drawsThen,
  fakePlayer,
  lcg,
} from '../test/voiceLeadingFixtures';
import { mouseClick } from '../test/mouseClick';
import type { DisplayMode } from './highlights';
import { EMPTY_VOICE_LEADING_SCORE, VoiceLeadingPanel, type VoiceLeadingScore } from './VoiceLeadingPanel';

afterEach(cleanup);

interface HarnessProps {
  labelMode: DisplayMode;
  fretCount: 12 | 24;
  random: () => number;
  withPlayer: boolean;
  initialStreak?: number;
}

function Harness({ labelMode, fretCount, random, withPlayer, initialStreak = 0 }: HarnessProps) {
  const [settings, setSettings] = useState<VoiceLeadingSettings>(DEFAULT_VOICE_LEADING_SETTINGS);
  const [score, setScore] = useState<VoiceLeadingScore>(EMPTY_VOICE_LEADING_SCORE);
  const [streak, setStreak] = useState(initialStreak);
  return (
    <VoiceLeadingPanel
      labelMode={labelMode}
      fretCount={fretCount}
      settings={settings}
      onSettingsChange={setSettings}
      score={score}
      onScoreChange={setScore}
      streak={streak}
      onStreakChange={setStreak}
      random={random}
      createPlayer={() => (withPlayer ? player : null)}
    />
  );
}

let player: FakePlayer;
let container: HTMLElement;
let current: HarnessProps;
let view: ReturnType<typeof render>;

function mount(props: Partial<HarnessProps> = {}) {
  current = {
    labelMode: 'names',
    fretCount: 24,
    random: drawsThen(C_MAJOR_PROMPT_DRAWS, lcg(3)),
    withPlayer: true,
    ...props,
  };
  view = render(<Harness {...current} />);
  container = view.container;
}

/** Rerenders the same panel instance with some props changed (state is kept). */
function update(props: Partial<HarnessProps>) {
  current = { ...current, ...props };
  view.rerender(<Harness {...current} />);
}

beforeEach(() => {
  player = fakePlayer();
  mount();
});

const text = (selector: string) => container.querySelector(selector)?.textContent;
const buttons = () => [...container.querySelectorAll('button')];
const byText = (label: string) => buttons().find((b) => b.textContent === label);
const click = (label: string) => {
  const button = byText(label);
  if (!button) throw new Error(`No button "${label}"`);
  fireEvent.click(button);
};
const clickLabel = (label: string) => {
  const target = container.querySelector(`[aria-label="${label}"]`);
  if (!target) throw new Error(`No target "${label}"`);
  fireEvent.click(target);
};
const mark = (f1: number, f2: number, f3: number) => {
  clickLabel(`Cuerda 3 (G), traste ${f1}`);
  clickLabel(`Cuerda 2 (B), traste ${f2}`);
  clickLabel(`Cuerda 1 (E), traste ${f3}`);
};
const markAll = (all: readonly (readonly number[])[]) => all.forEach(([a, b, c]) => mark(a!, b!, c!));
const stepButtons = () => [...container.querySelectorAll<HTMLButtonElement>('.voice-steps button')];
const stepTexts = () => stepButtons().map((b) => b.textContent);
const activeStepText = () => container.querySelector('.voice-steps [aria-current="step"]')?.textContent;
const resultTexts = () =>
  [...container.querySelectorAll('.voice-results li')].map((li) =>
    [...li.querySelectorAll('.result-summary, .result-string')].map((line) => line.textContent),
  );
const summaries = () => resultTexts().map((lines) => lines[0]);
const resultButton = (i: number) => container.querySelectorAll<HTMLElement>('.voice-results li button')[i]!;
const dots = () => container.querySelectorAll('.note-dot');
const dotLabels = () => [...container.querySelectorAll('.note-dot text')].map((t) => t.textContent);
const settingBox = (label: string) =>
  [...container.querySelectorAll<HTMLInputElement>('.practice-settings input')].find(
    (input) => input.parentElement?.textContent === label,
  ) as HTMLInputElement;
const frequenciesOf = (all: readonly (readonly number[])[]) => all.map((m) => chordFrequencies(marksToPositions(m, 3)));
const check = () => byText('Comprobar progresión') as HTMLButtonElement;
const WRONG_MARKS = [[9, 8, 8], [10, 10, 8], [4, 3, 3], [5, 5, 3]];
const keyshortcuts = (name: string) => byText(name)?.getAttribute('aria-keyshortcuts');
const pressEnter = () => fireEvent.keyDown(document.body, { key: 'Enter' });

describe('VoiceLeadingPanel', () => {
  it('shows the prompt, the string line and the reminder', () => {
    expect(text('.practice-title')).toBe('C – F – G – C');
    expect(text('.practice-body')).toBe('I–IV–V–I · típica de la música clásica · C mayor');
    expect(text('.voice-strings')).toBe('Cuerdas 3-2-1 · empieza en C en primera inversión');
    expect(text('.voice-reminder')).toBe(
      'Lleva cada voz a la nota más cercana del acorde siguiente; las notas comunes se quedan quietas.',
    );
  });

  it('advertises its shortcuts', () => {
    expect(keyshortcuts('Comprobar progresión')).toBe('Enter');
    expect(keyshortcuts('Siguiente')).toBe('ArrowRight');
  });

  it('shows the tab title and score in the header', () => {
    expect(text('.practice-header h2')).toBe('Conducción de voces');
    expect(container.querySelectorAll('.practice-score')).toHaveLength(1);
    expect(text('.practice-header .practice-score')).toBe('Aciertos: 0 de 0');
    expect(text('.practice-header .streak')).toBe('Racha: 0');
    expect(container.querySelector('.practice-header svg')).toBeNull();
  });

  it('a right progression shows the correct banner and grows the streak', () => {
    markAll(CORRECT_MARKS);
    click('Comprobar progresión');
    expect(text('.feedback')).toBe('¡Correcto! Cada voz fue a la nota más cercana.');
    expect(container.querySelector('.feedback-correct')).not.toBeNull();
    expect(text('.streak')).toBe('Racha: 1');
  });

  it('a wrong progression shows the incorrect banner and resets the streak', () => {
    cleanup();
    mount({ initialStreak: 3 });
    markAll(WRONG_MARKS);
    click('Comprobar progresión');
    expect(text('.feedback')).toBe('Algunas voces pueden moverse menos. Revisa los cambios de abajo.');
    expect(container.querySelector('.feedback-incorrect')).not.toBeNull();
    expect(text('.streak')).toBe('Racha: 0');
  });

  it('shows no banner before the check', () => {
    expect(container.querySelector('.feedback')).toBeNull();
  });

  it('checking again after Repetir progresión does not change the streak', () => {
    markAll(WRONG_MARKS);
    click('Comprobar progresión');
    click('Repetir progresión');
    markAll(CORRECT_MARKS);
    click('Comprobar progresión');
    expect(text('.streak')).toBe('Racha: 0');
    expect(text('.practice-score')).toBe('Aciertos: 0 de 1');
  });

  it('Enter checks and ArrowRight moves on', () => {
    pressEnter();
    expect(container.querySelector('.voice-results')).toBeNull();
    markAll(CORRECT_MARKS);
    pressEnter();
    expect(container.querySelector('.voice-results')).not.toBeNull();
    expect(text('.practice-score')).toBe('Aciertos: 1 de 1');
    pressEnter();
    expect(text('.practice-score')).toBe('Aciertos: 1 de 1');
    fireEvent.keyDown(document.body, { key: 'ArrowRight' });
    expect(container.querySelector('.voice-results')).toBeNull();
    expect(text('.practice-title')).not.toBe('C – F – G – C');
  });

  it('marks a chord, ticks its step and moves to the next one', () => {
    expect(activeStepText()).toBe('C');
    mark(9, 8, 8);
    expect(stepTexts()).toEqual(['C ✓', 'F', 'G', 'C']);
    expect(activeStepText()).toBe('F');
    expect(container.querySelectorAll('.ghost-dot')).toHaveLength(3);
  });

  it('ignores clicks on strings outside the set', () => {
    clickLabel('Cuerda 4 (D), traste 2');
    expect(dots()).toHaveLength(0);
    expect(stepTexts()).toEqual(['C', 'F', 'G', 'C']);
  });

  it('lets a step be clicked to fix it', () => {
    mark(9, 8, 8);
    mark(10, 10, 8);
    expect(activeStepText()).toBe('G');
    fireEvent.click(stepButtons()[0]!);
    expect(activeStepText()).toBe('C ✓');
    expect(dots()).toHaveLength(3);
    expect(container.querySelectorAll('.ghost-dot')).toHaveLength(0);
  });

  it('draws marks without labels before the check', () => {
    mark(9, 8, 8);
    fireEvent.click(stepButtons()[0]!);
    expect(dots()).toHaveLength(3);
    expect(dotLabels().every((label) => label === '')).toBe(true);
  });

  it('enables Comprobar progresión only when every chord has three notes', () => {
    expect(check().disabled).toBe(true);
    markAll(CORRECT_MARKS.slice(0, 3));
    expect(check().disabled).toBe(true);
    clickLabel('Cuerda 3 (G), traste 9');
    clickLabel('Cuerda 2 (B), traste 8');
    expect(check().disabled).toBe(true);
    clickLabel('Cuerda 1 (E), traste 8');
    expect(check().disabled).toBe(false);
  });

  it('reports every change and counts a right progression', () => {
    markAll(CORRECT_MARKS);
    click('Comprobar progresión');
    expect(summaries()).toEqual([
      'C → F: correcto. Total: 3 trastes.',
      'F → G: correcto. Total: 6 trastes.',
      'G → C: correcto. Total: 3 trastes.',
    ]);
    expect(resultTexts()[0]).toEqual([
      'C → F: correcto. Total: 3 trastes.',
      'Cuerda 3: E → F, sube 1 traste',
      'Cuerda 2: G → A, sube 2 trastes',
      'Cuerda 1: C se queda',
    ]);
    expect(stepTexts()).toEqual(['C ✓', 'F ✓', 'G ✓', 'C ✓']);
    expect(text('.practice-score')).toBe('Aciertos: 1 de 1');
    expect(player.calls).toEqual([frequenciesOf(CORRECT_MARKS)]);
    expect(check().disabled).toBe(true);
  });

  it('shows the closer voicing of a wrong change and plays both progressions', () => {
    markAll([[9, 8, 8], [10, 10, 8], [4, 3, 3], [5, 5, 3]]);
    click('Comprobar progresión');
    expect(resultTexts()[1]).toEqual([
      'F → G: tu G movía 18 trastes en total; la más cercana mueve 6 (G en segunda inversión).',
      'Cuerda 3: F → B, baja 6 trastes',
      'Cuerda 2: A → D, baja 7 trastes',
      'Cuerda 1: C → G, baja 5 trastes',
    ]);
    expect(stepTexts()).toEqual(['C ✓', 'F ✓', 'G ✗', 'C ✓']);
    expect(text('.practice-score')).toBe('Aciertos: 0 de 1');
    expect(player.calls[0]?.length).toBe(9);
    expect(player.calls[0]?.[4]).toEqual([]);
    fireEvent.click(resultButton(1));
    expect(resultButton(1).getAttribute('aria-pressed')).toBe('true');
    expect(container.querySelectorAll('.note-dot.recommended')).toHaveLength(3);
    expect(text('.voice-legend')).toBe(
      'Contorno discontinuo: tu F. Puntos llenos: tu G. Azul: la más cercana. Círculo rosa: notas que se quedan.',
    );
  });

  it('shows the click hint only after the check', () => {
    markAll(CORRECT_MARKS);
    expect(container.textContent).not.toContain('Haz clic en un cambio para verlo en el diapasón.');
    click('Comprobar progresión');
    expect(text('.voice-hint')).toBe('Haz clic en un cambio para verlo en el diapasón.');
  });

  it('names a wrong first chord and an invalid later chord', () => {
    markAll([[5, 5, 3], [10, 10, 8], [7, 8, 8], [9, 8, 8]]);
    click('Comprobar progresión');
    const lines = [...container.querySelectorAll('.voice-results li')].map((li) => li.textContent);
    expect(lines).toHaveLength(4);
    expect(lines[0]).toBe('El primer acorde debía ser C en primera inversión.');
    expect(lines[2]).toBe('Tu tercer acorde no es G.');
    expect(stepTexts()[0]).toBe('C ✗');
    expect(stepTexts()[2]).toBe('G ✗');
    expect(text('.practice-score')).toBe('Aciertos: 0 de 1');
  });

  it('labels the dots after the check following the label mode', () => {
    markAll(CORRECT_MARKS);
    click('Comprobar progresión');
    fireEvent.click(stepButtons()[0]!);
    expect(dotLabels()).toEqual(['E', 'G', 'C']);
    update({ labelMode: 'degrees' });
    expect(dotLabels()).toEqual(['3', '5', '1']);
  });

  it('counts only the first check of a prompt', () => {
    markAll([[9, 8, 8], [10, 10, 8], [4, 3, 3], [5, 5, 3]]);
    click('Comprobar progresión');
    click('Repetir progresión');
    markAll(CORRECT_MARKS);
    click('Comprobar progresión');
    expect(text('.practice-score')).toBe('Aciertos: 0 de 1');
  });

  it('Repetir progresión clears the marks and stops the sound', () => {
    markAll(CORRECT_MARKS);
    click('Comprobar progresión');
    const stops = player.stopCalls;
    click('Repetir progresión');
    expect(player.stopCalls).toBe(stops + 1);
    expect(dots()).toHaveLength(0);
    expect(container.querySelector('.voice-results')).toBeNull();
    expect(stepTexts()).toEqual(['C', 'F', 'G', 'C']);
    expect(activeStepText()).toBe('C');
    expect(text('.practice-title')).toBe('C – F – G – C');
  });

  it('Siguiente stops the sound and never repeats the previous prompt', () => {
    // The second draw replays the first prompt exactly; it must be rejected and redrawn.
    cleanup();
    mount({ random: drawsThen([...C_MAJOR_PROMPT_DRAWS, ...C_MAJOR_PROMPT_DRAWS], () => 0.9) });
    const before = `${text('.practice-title')} | ${text('.voice-strings')}`;
    markAll(CORRECT_MARKS);
    const stops = player.stopCalls;
    click('Siguiente');
    expect(player.stopCalls).toBe(stops + 1);
    expect(`${text('.practice-title')} | ${text('.voice-strings')}`).not.toBe(before);
    expect(dots()).toHaveLength(0);
    expect(stepTexts().every((label) => !label?.includes('✓'))).toBe(true);
  });

  it('Siguiente resets the counted flag so the next prompt counts again', () => {
    const SECOND_PROMPT_DRAWS = [0, 0.5, 0.9, 0.4];
    cleanup();
    mount({ random: drawsThen([...C_MAJOR_PROMPT_DRAWS, ...SECOND_PROMPT_DRAWS], lcg(5)) });
    markAll(CORRECT_MARKS);
    click('Comprobar progresión');
    expect(text('.practice-score')).toBe('Aciertos: 1 de 1');
    click('Siguiente');
    expect(text('.practice-title')).not.toBe('C – F – G – C');
    // Any complete marks on the new prompt are a wrong progression: it must count as a second, failed attempt.
    stepButtons().forEach(() => mark(1, 1, 1));
    expect(check().disabled).toBe(false);
    click('Comprobar progresión');
    expect(text('.practice-score')).toBe('Aciertos: 1 de 2');
  });

  it('keeps the board height when a wrong change shows its closest voicing', () => {
    const viewBox = () => container.querySelector('svg')?.getAttribute('viewBox');
    const before = viewBox();
    markAll([[9, 8, 8], [10, 10, 8], [4, 3, 3], [5, 5, 3]]);
    click('Comprobar progresión');
    fireEvent.click(resultButton(1));
    expect(container.querySelectorAll('.note-dot.recommended')).toHaveLength(3);
    expect(viewBox()).toBe(before);
  });

  it('replays each progression with its button', () => {
    markAll([[9, 8, 8], [10, 10, 8], [4, 3, 3], [5, 5, 3]]);
    click('Comprobar progresión');
    const wrong = [[9, 8, 8], [10, 10, 8], [4, 3, 3], [5, 5, 3]];
    click('Escuchar la mía');
    expect(player.calls[1]).toEqual(frequenciesOf(wrong));
    click('Escuchar la recomendada');
    const chain = player.calls[2]!;
    expect(chain).toHaveLength(4);
    expect(chain[0]).toEqual(frequenciesOf([[9, 8, 8]])[0]);
    expect(chain.every((chord) => chord.length === 3)).toBe(true);
  });

  it('hides the listen buttons before the check', () => {
    expect(byText('Escuchar la mía')).toBeUndefined();
    expect(byText('Escuchar la recomendada')).toBeUndefined();
  });

  it('hides the listen buttons and still works without audio', () => {
    cleanup();
    mount({ withPlayer: false });
    markAll(CORRECT_MARKS);
    expect(() => click('Comprobar progresión')).not.toThrow();
    expect(text('.practice-score')).toBe('Aciertos: 1 de 1');
    expect(byText('Escuchar la mía')).toBeUndefined();
    expect(byText('Escuchar la recomendada')).toBeUndefined();
    expect(() => click('Repetir progresión')).not.toThrow();
    expect(() => click('Siguiente')).not.toThrow();
  });

  it('disposes the player when it unmounts and stops the sound', () => {
    expect(player.disposeCalls).toBe(0);
    const stops = player.stopCalls;
    view.unmount();
    expect(player.stopCalls).toBe(stops + 1);
    expect(player.disposeCalls).toBe(1);
  });

  it('clears the marks and the check when the fret count changes, keeping the score', () => {
    markAll(CORRECT_MARKS);
    click('Comprobar progresión');
    expect(text('.practice-score')).toBe('Aciertos: 1 de 1');
    update({ fretCount: 12 });
    expect(dots()).toHaveLength(0);
    expect(container.querySelector('.voice-results')).toBeNull();
    expect(stepTexts()).toEqual(['C', 'F', 'G', 'C']);
    expect(text('.practice-score')).toBe('Aciertos: 1 de 1');
    expect(text('.practice-title')).toBe('C – F – G – C');
  });

  it('explains that the outline is the closest voicing when the chord before was not valid', () => {
    markAll([[9, 8, 8], [10, 10, 8], [1, 1, 1], [5, 5, 3]]);
    click('Comprobar progresión');
    fireEvent.click(resultButton(2));
    expect(text('.voice-legend')).toBe(
      'Contorno discontinuo: la más cercana para tu G. Puntos llenos: tu C. Azul: la más cercana. Círculo rosa: notas que se quedan.',
    );
    expect(container.querySelectorAll('.ghost-dot')).toHaveLength(3);
  });

  it('stops the sound when the fret count changes', () => {
    markAll(CORRECT_MARKS);
    click('Comprobar progresión');
    const stops = player.stopCalls;
    update({ fretCount: 12 });
    expect(player.stopCalls).toBe(stops + 1);
  });

  it('replaces a prompt that no longer fits when the board shrinks to 12 frets', () => {
    cleanup();
    mount({ random: drawsThen(WIDE_ONLY_PROMPT_DRAWS, lcg(7)) });
    expect(text('.practice-title')).toBe('Bm – G – D – A');
    update({ fretCount: 12 });
    expect(text('.practice-title')).not.toBe('Bm – G – D – A');
    expect(text('.practice-score')).toBe('Aciertos: 0 de 0');
  });

  it('keeps the string-set group non-empty and applies it to the next prompt', () => {
    const labels = ['Cuerdas 6-5-4', 'Cuerdas 5-4-3', 'Cuerdas 4-3-2', 'Cuerdas 3-2-1'];
    fireEvent.click(settingBox(labels[0]!));
    fireEvent.click(settingBox(labels[1]!));
    fireEvent.click(settingBox(labels[2]!));
    expect(settingBox(labels[3]!).checked).toBe(true);
    fireEvent.click(settingBox(labels[3]!));
    expect(settingBox(labels[3]!).checked).toBe(true);
    click('Siguiente');
    expect(text('.voice-strings')?.startsWith('Cuerdas 3-2-1')).toBe(true);
  });

  it('styles Comprobar progresión as the primary action', () => {
    expect(check().classList.contains('btn-primary')).toBe(true);
  });

  it('after a real mouse click on a chord step, Enter from the focused element still checks', () => {
    markAll(CORRECT_MARKS);
    const step = stepButtons()[1]!;
    expect(fireEvent.mouseDown(step)).toBe(false);
    mouseClick(step);
    expect(document.activeElement).not.toBe(step);
    fireEvent.keyDown(document.activeElement ?? document.body, { key: 'Enter' });
    expect(container.querySelector('.voice-results')).not.toBeNull();
  });
});
