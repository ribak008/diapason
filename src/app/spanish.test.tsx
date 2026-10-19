// @vitest-environment jsdom
import { cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { App } from './App';

afterEach(cleanup);

/** Whole English words that must never appear in what a person reads or hears. */
const ENGLISH =
  /\b(chord|explorer|scales?|notes|frets?|string|open|degrees?|triad|seventh|signature|relative|sharps?|flats?|major|minor|tends?|back to|detected|root|labels|intervals|circle|harmony|click|stable|clear|voicing|the|and|with|of|for|why|what|are|neighbours)\b/i;

function readableText(container: HTMLElement): string[] {
  const texts = [container.textContent ?? ''];
  container.querySelectorAll('[aria-label]').forEach((el) => {
    texts.push(el.getAttribute('aria-label') ?? '');
  });
  return texts;
}

function expectNoEnglish(container: HTMLElement, where: string) {
  for (const text of readableText(container)) {
    expect(text, where).not.toMatch(ENGLISH);
  }
}

/** Clicks every degree, then every idea of that degree, scanning after each click. */
function sweepDegrees(
  container: HTMLElement,
  getByLabelText: (label: string) => HTMLElement,
  labels: string[],
): number {
  let ideasClicked = 0;
  for (const label of labels) {
    fireEvent.click(getByLabelText(label));
    expectNoEnglish(container, `explorer, ${label}`);
    const ideaButtons = Array.from(
      container.querySelectorAll<HTMLButtonElement>('.degree-ideas li button'),
    );
    for (const button of ideaButtons) {
      fireEvent.click(button);
      ideasClicked += 1;
      expectNoEnglish(container, `explorer, ${label}, idea ${button.textContent ?? ''}`);
    }
  }
  return ideasClicked;
}

describe('the interface is in Spanish', () => {
  it('has no English words in the notes and scales tab', () => {
    const { container } = render(<App />);
    expectNoEnglish(container, 'notes tab');
  });

  it('has no English words in the chord detector, empty and with a chord', () => {
    const { container, getByRole, getByLabelText } = render(<App />);
    fireEvent.click(getByRole('tab', { name: 'Detector de acordes' }));
    expectNoEnglish(container, 'chord tab (empty)');
    fireEvent.click(getByLabelText('Cuerda 2 (A), traste 3'));
    fireEvent.click(getByLabelText('Cuerda 3 (D), traste 2'));
    fireEvent.click(getByLabelText('Cuerda 4 (G), al aire'));
    expectNoEnglish(container, 'chord tab (with notes)');
  });

  it('has no English words in the key explorer, major and minor, with a chord chosen', () => {
    const { container, getByRole, getByLabelText } = render(<App />);
    fireEvent.click(getByRole('tab', { name: 'Explorador de tonalidad' }));
    expectNoEnglish(container, 'explorer, C major');
    fireEvent.click(getByLabelText('Grado V'));
    expectNoEnglish(container, 'explorer, degree V');
    fireEvent.click(getByRole('button', { name: 'Vaug Gaug' }));
    expectNoEnglish(container, 'explorer, chord chosen');
    fireEvent.click(getByLabelText('E menor, 1 sostenido'));
    expectNoEnglish(container, 'explorer, E minor');
    fireEvent.click(getByLabelText('Grado v'));
    expectNoEnglish(container, 'explorer, minor degree');
    fireEvent.click(getByLabelText('F# mayor, 6 sostenidos (también Gb mayor)'));
    expectNoEnglish(container, 'explorer, F# major');
  });

  it('has no English words in any degree or idea of C major', () => {
    const { container, getByRole, getByLabelText } = render(<App />);
    fireEvent.click(getByRole('tab', { name: 'Explorador de tonalidad' }));
    const clicked = sweepDegrees(container, getByLabelText, [
      'Grado I',
      'Grado ii',
      'Grado iii',
      'Grado IV',
      'Grado V',
      'Grado vi',
      'Grado vii°',
    ]);
    expect(clicked).toBe(19);
  });

  it('has no English words in any degree or idea of A minor', () => {
    const { container, getByRole, getByLabelText } = render(<App />);
    fireEvent.click(getByRole('tab', { name: 'Explorador de tonalidad' }));
    fireEvent.click(getByLabelText('A menor, sin alteraciones'));
    const clicked = sweepDegrees(container, getByLabelText, [
      'Grado i',
      'Grado ii°',
      'Grado III',
      'Grado iv',
      'Grado v',
      'Grado VI',
      'Grado VII',
    ]);
    expect(clicked).toBe(12);
  });
});
