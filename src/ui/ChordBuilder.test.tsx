// @vitest-environment jsdom
import { cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ChordBuilder } from './ChordBuilder';

afterEach(cleanup);

type Mode = 'names' | 'degrees' | 'intervals';

const renderBuilder = (labelMode: Mode = 'names', fretCount: 12 | 24 = 12) =>
  render(<ChordBuilder labelMode={labelMode} fretCount={fretCount} />);

const texts = (container: HTMLElement, selector: string) =>
  [...container.querySelectorAll(selector)].map((node) => node.textContent);
const dotLabels = (container: HTMLElement, selector = '.note-dot text') => new Set(texts(container, selector));
const optionTexts = (select: HTMLElement) => [...select.querySelectorAll('option')].map((option) => option.textContent);
const pick = (getByLabelText: (label: string) => HTMLElement, label: string, value: string) =>
  fireEvent.change(getByLabelText(label), { target: { value } });
const warnings = (container: HTMLElement) => texts(container, '.builder-warning');

/** Positions of C, E and G on the neck: 6 + 8 + 7 on 12 frets, 12 + 14 + 13 on 24. */
const DEFAULT_DOTS_12 = 21;
const DEFAULT_DOTS_24 = 39;
const NATURAL_11_WARNING = 'La 11.ª natural choca con la 3.ª mayor del acorde. Prueba con la 11.ª sostenida.';

describe('ChordBuilder', () => {
  it('announces the clash warning as a status region and renders none without a warning', () => {
    const { container, getByLabelText } = renderBuilder();
    expect(container.querySelectorAll('[role="status"]')).toHaveLength(0);
    pick(getByLabelText, 'Oncena', 'natural');
    const status = container.querySelectorAll('[role="status"]');
    expect(status).toHaveLength(1);
    expect(status[0]?.classList.contains('builder-warning')).toBe(true);
    pick(getByLabelText, 'Oncena', 'none');
    expect(container.querySelectorAll('[role="status"]')).toHaveLength(0);
  });

  it('starts with C major: its name as a heading, three tones, no warning and no extension chosen', () => {
    const { container, getByLabelText, getByRole } = renderBuilder();
    expect((getByLabelText('Raíz') as HTMLSelectElement).value).toBe('0');
    expect((getByLabelText('Tipo base') as HTMLSelectElement).value).toBe('maj');
    for (const label of ['Séptima', 'Novena', 'Oncena', 'Trecena']) {
      expect((getByLabelText(label) as HTMLSelectElement).value, label).toBe('none');
    }
    expect(getByRole('heading', { name: 'C' })).toBeTruthy();
    expect(texts(container, '.tone-note')).toEqual(['C', 'E', 'G']);
    expect(texts(container, '.tone-degree')).toEqual(['1', '3', '5']);
    expect(texts(container, '.tone-interval')).toEqual(['J1', 'M3', 'J5']);
    expect(getByLabelText('Notas de C')).toBeTruthy();
    expect(warnings(container)).toEqual([]);
    expect(dotLabels(container)).toEqual(new Set(['C', 'E', 'G']));
    expect(container.querySelectorAll('.note-dot')).toHaveLength(DEFAULT_DOTS_12);
  });

  it('offers the base types and every extension choice in Spanish', () => {
    const { getByLabelText } = renderBuilder();
    expect(optionTexts(getByLabelText('Tipo base'))).toEqual([
      'Mayor',
      'Menor',
      'Disminuido',
      'Aumentado',
      'Mayor con 5.ª bemol',
    ]);
    expect(optionTexts(getByLabelText('Séptima'))).toEqual(['Ninguna', 'Menor (b7)', 'Mayor (7)', 'Disminuida (bb7)']);
    expect(optionTexts(getByLabelText('Novena'))).toEqual(['Ninguna', 'Bemol (b9)', 'Natural (9)', 'Sostenida (#9)']);
    expect(optionTexts(getByLabelText('Oncena'))).toEqual(['Ninguna', 'Natural (11)', 'Sostenida (#11)']);
    expect(optionTexts(getByLabelText('Trecena'))).toEqual(['Ninguna', 'Bemol (b13)', 'Natural (13)']);
    expect([...(getByLabelText('Séptima') as HTMLSelectElement).options].map((option) => option.value)).toEqual([
      'none',
      'minor',
      'major',
      'diminished',
    ]);
  });

  it('spells the root options with the Practice spelling of the chosen base type and keeps the pitch class', () => {
    const { container, getByLabelText } = renderBuilder();
    const root = getByLabelText('Raíz') as HTMLSelectElement;
    expect([...root.options].map((option) => option.value)).toEqual(Array.from({ length: 12 }, (_, pc) => String(pc)));
    expect(optionTexts(root)).toEqual(['C', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B']);
    pick(getByLabelText, 'Raíz', '1');
    expect(texts(container, '.builder-name')).toEqual(['Db']);
    pick(getByLabelText, 'Tipo base', 'min');
    expect(root.value).toBe('1');
    expect(optionTexts(root)).toEqual(['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'G#', 'A', 'Bb', 'B']);
    expect(texts(container, '.builder-name')).toEqual(['C#m']);
    expect(texts(container, '.tone-note')).toEqual(['C#', 'E', 'G#']);
  });

  it('updates the heading, the tone list and the fretboard labels when the selectors change', () => {
    const { container, getByLabelText } = renderBuilder();
    pick(getByLabelText, 'Séptima', 'major');
    expect(texts(container, '.builder-name')).toEqual(['Cmaj7']);
    expect(texts(container, '.tone-note')).toEqual(['C', 'E', 'G', 'B']);
    expect(dotLabels(container)).toEqual(new Set(['C', 'E', 'G', 'B']));
    pick(getByLabelText, 'Novena', 'natural');
    pick(getByLabelText, 'Oncena', 'sharp');
    expect(texts(container, '.builder-name')).toEqual(['Cmaj7(9,#11)']);
    expect(texts(container, '.tone-note')).toEqual(['C', 'E', 'G', 'B', 'D', 'F#']);
    expect(texts(container, '.tone-degree')).toEqual(['1', '3', '5', '7', '9', '#11']);
    expect(texts(container, '.tone-interval')).toEqual(['J1', 'M3', 'J5', 'M7', 'M9', 'aug11']);
    expect(dotLabels(container)).toEqual(new Set(['C', 'E', 'G', 'B', 'D', 'F#']));
    expect(getByLabelText('Notas de Cmaj7(9,#11)')).toBeTruthy();
    pick(getByLabelText, 'Séptima', 'none');
    pick(getByLabelText, 'Oncena', 'none');
    pick(getByLabelText, 'Trecena', 'natural');
    expect(texts(container, '.builder-name')).toEqual(['C(add9,add13)']);
    pick(getByLabelText, 'Tipo base', 'dim');
    pick(getByLabelText, 'Séptima', 'diminished');
    expect(texts(container, '.builder-name')).toEqual(['Cdim7(9,13)']);
    expect(texts(container, '.tone-note')).toEqual(['C', 'Eb', 'Gb', 'Bbb', 'D', 'A']);
  });

  it('shows the warning only for the natural 11th over a major third', () => {
    const { container, getByLabelText } = renderBuilder();
    pick(getByLabelText, 'Oncena', 'natural');
    expect(warnings(container)).toEqual([NATURAL_11_WARNING]);
    pick(getByLabelText, 'Séptima', 'minor');
    expect(warnings(container)).toEqual([NATURAL_11_WARNING]);
    pick(getByLabelText, 'Oncena', 'sharp');
    expect(warnings(container)).toEqual([]);
    pick(getByLabelText, 'Oncena', 'natural');
    for (const [quality, shown] of [
      ['min', false],
      ['dim', false],
      ['aug', true],
      ['majb5', true],
      ['maj', true],
    ] as const) {
      pick(getByLabelText, 'Tipo base', quality);
      expect(warnings(container), quality).toEqual(shown ? [NATURAL_11_WARNING] : []);
    }
    pick(getByLabelText, 'Oncena', 'none');
    expect(warnings(container)).toEqual([]);
  });

  it('labels the dots by degree or interval and keeps the chord root in the root colour', () => {
    const degrees = renderBuilder('degrees');
    expect(dotLabels(degrees.container)).toEqual(new Set(['1', '3', '5']));
    pick(degrees.getByLabelText, 'Séptima', 'minor');
    pick(degrees.getByLabelText, 'Novena', 'flat');
    expect(dotLabels(degrees.container)).toEqual(new Set(['1', '3', '5', 'b7', 'b9']));
    expect(dotLabels(degrees.container, '.note-dot.root text')).toEqual(new Set(['1']));
    cleanup();
    const intervals = renderBuilder('intervals');
    pick(intervals.getByLabelText, 'Raíz', '7');
    pick(intervals.getByLabelText, 'Trecena', 'natural');
    expect(dotLabels(intervals.container)).toEqual(new Set(['J1', 'M3', 'J5', 'M13']));
    expect(dotLabels(intervals.container, '.note-dot.root text')).toEqual(new Set(['J1']));
    cleanup();
    const names = renderBuilder('names');
    pick(names.getByLabelText, 'Raíz', '2');
    pick(names.getByLabelText, 'Séptima', 'minor');
    expect(dotLabels(names.container)).toEqual(new Set(['D', 'F#', 'A', 'C']));
    expect(dotLabels(names.container, '.note-dot.root text')).toEqual(new Set(['D']));
    expect(names.container.querySelectorAll('.note-dot.root')).toHaveLength(
      [...names.container.querySelectorAll('.note-dot text')].filter((node) => node.textContent === 'D').length,
    );
  });

  it('follows the fret count: more positions on 24 frets than on 12', () => {
    const { container, rerender } = renderBuilder('names', 12);
    expect(container.querySelectorAll('.fret-number')).toHaveLength(12);
    expect(container.querySelectorAll('.note-dot')).toHaveLength(DEFAULT_DOTS_12);
    rerender(<ChordBuilder labelMode="names" fretCount={24} />);
    expect(container.querySelectorAll('.fret-number')).toHaveLength(24);
    expect(container.querySelectorAll('.note-dot')).toHaveLength(DEFAULT_DOTS_24);
  });

  it('lists both tones that share a pitch class but draws one dot per position, with no duplicate keys', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    try {
      const { container, getByLabelText } = renderBuilder();
      pick(getByLabelText, 'Tipo base', 'min');
      const minorDots = container.querySelectorAll('.note-dot').length;
      pick(getByLabelText, 'Novena', 'sharp'); // D# sounds as the Eb of the minor third
      expect(texts(container, '.builder-name')).toEqual(['Cm(add#9)']);
      expect(texts(container, '.tone-note')).toEqual(['C', 'Eb', 'G', 'D#']);
      expect(dotLabels(container)).toEqual(new Set(['C', 'Eb', 'G']));
      expect(container.querySelectorAll('.note-dot')).toHaveLength(minorDots);
      pick(getByLabelText, 'Tipo base', 'dim');
      pick(getByLabelText, 'Séptima', 'diminished');
      pick(getByLabelText, 'Trecena', 'natural'); // Bbb and A sound the same
      expect(texts(container, '.tone-note')).toEqual(['C', 'Eb', 'Gb', 'Bbb', 'D#', 'A']);
      expect(dotLabels(container)).toEqual(new Set(['C', 'Eb', 'Gb', 'Bbb']));
      expect(error).not.toHaveBeenCalled();
    } finally {
      error.mockRestore();
    }
  });

  it('draws only the fretboard, with no click targets and no shape tags', () => {
    const { container } = renderBuilder();
    expect(container.querySelectorAll('.fretboard')).toHaveLength(1);
    expect(container.querySelectorAll('.fretboard .hit')).toHaveLength(0);
    expect(container.querySelectorAll('.shape-tag, .shape-outline')).toHaveLength(0);
  });
});
