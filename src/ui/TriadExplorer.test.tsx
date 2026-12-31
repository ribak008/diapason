// @vitest-environment jsdom
import { cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { TriadExplorer } from './TriadExplorer';

afterEach(cleanup);

type Mode = 'names' | 'degrees' | 'intervals';

const renderExplorer = (labelMode: Mode = 'names', fretCount: 12 | 24 = 12) =>
  render(<TriadExplorer labelMode={labelMode} fretCount={fretCount} />);

const texts = (container: HTMLElement, selector: string) =>
  [...container.querySelectorAll(selector)].map((node) => node.textContent);
const dotLabels = (container: HTMLElement, selector = '.note-dot text') => new Set(texts(container, selector));
const optionTexts = (select: HTMLElement) => [...select.querySelectorAll('option')].map((option) => option.textContent);
const emptyLines = (container: HTMLElement) => texts(container, '.triad-empty');

describe('TriadExplorer', () => {
  it('starts with C major on strings 6-5-4 and shows its three inversions, each with an outline and a tag', () => {
    const { container, getByLabelText } = renderExplorer();
    expect((getByLabelText('Raíz') as HTMLSelectElement).value).toBe('0');
    expect((getByLabelText('Tipo de acorde') as HTMLSelectElement).value).toBe('maj');
    expect((getByLabelText('Grupo de cuerdas') as HTMLSelectElement).value).toBe('0');
    expect(texts(container, '.shape-tag')).toEqual([
      '★ Posición fundamental',
      'Primera inversión',
      'Segunda inversión',
    ]);
    expect(container.querySelectorAll('.shape-outline')).toHaveLength(3);
    expect(container.querySelectorAll('.note-dot')).toHaveLength(9);
    expect(emptyLines(container)).toEqual([]);
  });

  it('draws only the notes of the shapes, with the chord root in the root colour', () => {
    const { container } = renderExplorer();
    expect(dotLabels(container)).toEqual(new Set(['C', 'E', 'G']));
    expect(texts(container, '.note-dot.root text')).toEqual(['C', 'C', 'C']);
    expect(container.querySelectorAll('.note-ring')).toHaveLength(0);
  });

  it('redraws when the root, the chord type and the string set change', () => {
    const { container, getByLabelText } = renderExplorer();
    const firstOutline = container.querySelector('.shape-outline')?.getAttribute('d');
    fireEvent.change(getByLabelText('Raíz'), { target: { value: '2' } });
    fireEvent.change(getByLabelText('Tipo de acorde'), { target: { value: 'min' } });
    fireEvent.change(getByLabelText('Grupo de cuerdas'), { target: { value: '1' } });
    expect(dotLabels(container)).toEqual(new Set(['D', 'F', 'A']));
    expect(container.querySelectorAll('.shape-outline')).toHaveLength(3);
    expect(container.querySelector('.shape-outline')?.getAttribute('d')).not.toBe(firstOutline);
    fireEvent.change(getByLabelText('Tipo de acorde'), { target: { value: 'dim' } });
    expect(dotLabels(container)).toEqual(new Set(['D', 'F', 'Ab']));
    fireEvent.change(getByLabelText('Tipo de acorde'), { target: { value: 'majb5' } });
    expect(dotLabels(container)).toEqual(new Set(['D', 'F#', 'Ab']));
  });

  it('spells the root options with the Practice spelling of the chosen type and keeps the pitch class', () => {
    const { container, getByLabelText } = renderExplorer();
    const root = getByLabelText('Raíz') as HTMLSelectElement;
    expect([...root.options].map((option) => option.value)).toEqual(Array.from({ length: 12 }, (_, pc) => String(pc)));
    expect(optionTexts(root)).toEqual(['C', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B']);
    fireEvent.change(root, { target: { value: '1' } });
    expect(dotLabels(container)).toEqual(new Set(['Db', 'F', 'Ab']));
    fireEvent.change(getByLabelText('Tipo de acorde'), { target: { value: 'min' } });
    expect(root.value).toBe('1');
    expect(optionTexts(root)).toEqual(['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'G#', 'A', 'Bb', 'B']);
    expect(dotLabels(container)).toEqual(new Set(['C#', 'E', 'G#']));
  });

  it('offers the chord types and the string sets in Spanish', () => {
    const { getByLabelText } = renderExplorer();
    expect(optionTexts(getByLabelText('Tipo de acorde'))).toEqual([
      'Mayor',
      'Menor',
      'Disminuido',
      'Aumentado',
      'Mayor con 5.ª bemol',
    ]);
    expect(optionTexts(getByLabelText('Grupo de cuerdas'))).toEqual([
      'Cuerdas 6-5-4',
      'Cuerdas 5-4-3',
      'Cuerdas 4-3-2',
      'Cuerdas 3-2-1',
    ]);
  });

  it('labels the dots by degree or interval of the chord', () => {
    const degrees = renderExplorer('degrees');
    expect(dotLabels(degrees.container)).toEqual(new Set(['1', '3', '5']));
    cleanup();
    const intervals = renderExplorer('intervals');
    expect(dotLabels(intervals.container)).toEqual(new Set(['J1', 'M3', 'J5']));
    expect(texts(intervals.container, '.note-dot.root text')).toEqual(['J1', 'J1', 'J1']);
  });

  it('says which inversion has no shape in the visible frets', () => {
    const { container, getByLabelText } = renderExplorer();
    fireEvent.change(getByLabelText('Raíz'), { target: { value: '5' } }); // F major on strings 6-5-4
    expect(texts(container, '.shape-tag')).toEqual(['Primera inversión', 'Segunda inversión']);
    expect(container.querySelectorAll('.note-dot')).toHaveLength(6);
    expect(emptyLines(container)).toEqual([
      'Sin forma de hasta 5 trastes para la posición fundamental en los primeros 12 trastes. Prueba con 24 trastes.',
    ]);
    fireEvent.change(getByLabelText('Raíz'), { target: { value: '2' } });
    fireEvent.change(getByLabelText('Tipo de acorde'), { target: { value: 'aug' } });
    fireEvent.change(getByLabelText('Grupo de cuerdas'), { target: { value: '1' } }); // D augmented on strings 5-4-3
    expect(emptyLines(container)).toEqual([
      'Sin forma de hasta 5 trastes para la segunda inversión en los primeros 12 trastes. Prueba con 24 trastes.',
    ]);
    fireEvent.change(getByLabelText('Raíz'), { target: { value: '9' } });
    fireEvent.change(getByLabelText('Tipo de acorde'), { target: { value: 'maj' } });
    fireEvent.change(getByLabelText('Grupo de cuerdas'), { target: { value: '0' } });
    expect(emptyLines(container)).toEqual([]);
  });

  it('shows more shapes on 24 frets than on 12, and finds an inversion that is missing on 12', () => {
    const { container, getByLabelText, rerender } = renderExplorer('names', 12);
    expect(container.querySelectorAll('.shape-outline')).toHaveLength(3);
    expect(container.querySelectorAll('.fret-number')).toHaveLength(12);
    rerender(<TriadExplorer labelMode="names" fretCount={24} />);
    expect(container.querySelectorAll('.shape-outline')).toHaveLength(6);
    expect(container.querySelectorAll('.note-dot')).toHaveLength(18);
    expect(container.querySelectorAll('.fret-number')).toHaveLength(24);
    fireEvent.change(getByLabelText('Raíz'), { target: { value: '5' } }); // F major: root position starts at fret 12
    expect(emptyLines(container)).toEqual([]);
    expect(container.querySelectorAll('.shape-outline')).toHaveLength(5);
    rerender(<TriadExplorer labelMode="names" fretCount={12} />);
    expect(emptyLines(container)).toHaveLength(1);
  });

  it('marks only the root position tag with one decorative star', () => {
    const { container } = renderExplorer();
    const [rootTag, firstTag, secondTag] = [...container.querySelectorAll('.shape-tag')];
    expect(container.querySelectorAll('.shape-star')).toHaveLength(1);
    expect(rootTag?.querySelectorAll('.shape-star')).toHaveLength(1);
    expect(rootTag?.querySelector('.shape-star')?.getAttribute('aria-hidden')).toBe('true');
    expect(rootTag?.lastChild?.textContent).toBe('Posición fundamental');
    expect(firstTag?.querySelector('.shape-star')).toBeNull();
    expect(secondTag?.querySelector('.shape-star')).toBeNull();
  });

  it('stars every root position shape on 24 frets, and only those', () => {
    const { container } = renderExplorer('names', 24);
    const tags = [...container.querySelectorAll('.shape-tag')];
    const rootTags = tags.filter((tag) => tag.textContent?.endsWith('Posición fundamental'));
    expect(rootTags.length).toBeGreaterThan(1);
    expect(container.querySelectorAll('.shape-star')).toHaveLength(rootTags.length);
    for (const tag of tags) {
      expect(tag.querySelectorAll('.shape-star')).toHaveLength(rootTags.includes(tag) ? 1 : 0);
    }
  });

  describe('open triads', () => {
    const openExplorer = (fretCount: 12 | 24 = 12, labelMode: Mode = 'names') => {
      const utils = renderExplorer(labelMode, fretCount);
      fireEvent.change(utils.getByLabelText('Disposición'), { target: { value: 'open' } });
      return utils;
    };
    const chooseSet = (utils: ReturnType<typeof renderExplorer>, label: string) => {
      const select = utils.getByLabelText('Grupo de cuerdas') as HTMLSelectElement;
      const option = [...select.options].find((o) => o.textContent === label) as HTMLOptionElement;
      fireEvent.change(select, { target: { value: option.value } });
    };

    it('starts closed and offers both layouts', () => {
      const { getByLabelText } = renderExplorer();
      const layout = getByLabelText('Disposición') as HTMLSelectElement;
      expect(layout.value).toBe('closed');
      expect(optionTexts(layout)).toEqual(['Cerrada', 'Abierta']);
    });

    it('lists the eight open sets and draws the three inversions of C major on 6-5-3', () => {
      const { container, getByLabelText } = openExplorer();
      const sets = getByLabelText('Grupo de cuerdas') as HTMLSelectElement;
      expect(optionTexts(sets)).toEqual([
        'Cuerdas 6-5-3',
        'Cuerdas 6-4-3',
        'Cuerdas 6-4-2',
        'Cuerdas 5-4-2',
        'Cuerdas 5-3-2',
        'Cuerdas 5-3-1',
        'Cuerdas 4-3-1',
        'Cuerdas 4-2-1',
      ]);
      expect(sets.selectedOptions[0]?.textContent).toBe('Cuerdas 6-5-3');
      expect(texts(container, '.shape-tag')).toEqual(['★ Posición fundamental', 'Primera inversión', 'Segunda inversión']);
      expect(container.querySelectorAll('.shape-outline')).toHaveLength(3);
      expect(container.querySelectorAll('.note-dot')).toHaveLength(9);
      expect(dotLabels(container)).toEqual(new Set(['C', 'E', 'G']));
    });

    it('goes back to the first closed set', () => {
      const utils = openExplorer();
      chooseSet(utils, 'Cuerdas 4-2-1');
      fireEvent.change(utils.getByLabelText('Disposición'), { target: { value: 'closed' } });
      const sets = utils.getByLabelText('Grupo de cuerdas') as HTMLSelectElement;
      expect(sets.options).toHaveLength(4);
      expect(sets.selectedOptions[0]?.textContent).toBe('Cuerdas 6-5-4');
      expect(utils.container.querySelectorAll('.note-dot')).toHaveLength(9);
    });

    it('labels the dots by degree', () => {
      expect(dotLabels(openExplorer(12, 'degrees').container)).toEqual(new Set(['1', '3', '5']));
    });

    it('suggests 24 frets, with the reach of six, only for a shape that exists there', () => {
      const utils = openExplorer();
      chooseSet(utils, 'Cuerdas 5-4-2'); // C major: the second inversion starts at fret 10 and reaches 14
      expect(emptyLines(utils.container)).toEqual([
        'Sin forma de hasta 6 trastes para la segunda inversión en los primeros 12 trastes. Prueba con 24 trastes.',
      ]);
    });

    it.each([12, 24] as const)('does not suggest 24 frets for a shape that exists nowhere (%i frets)', (fretCount) => {
      const utils = openExplorer(fretCount);
      fireEvent.change(utils.getByLabelText('Tipo de acorde'), { target: { value: 'majb5' } });
      chooseSet(utils, 'Cuerdas 5-3-2');
      expect(emptyLines(utils.container)).toContain(
        'Sin forma de hasta 6 trastes para la posición fundamental en este grupo de cuerdas.',
      );
    });
  });
});
