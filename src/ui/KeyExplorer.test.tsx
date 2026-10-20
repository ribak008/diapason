// @vitest-environment jsdom
import { cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { KeyExplorer } from './KeyExplorer';

afterEach(cleanup);

const text = (container: HTMLElement, selector: string) =>
  container.querySelector(selector)?.textContent;

const dotLabels = (container: HTMLElement, selector = '.note-dot text') =>
  new Set([...container.querySelectorAll(selector)].map((t) => t.textContent));

describe('KeyExplorer', () => {
  it('describes G major', () => {
    const { container } = render(
      <KeyExplorer
        selection={{ position: 1, mode: 'major' }}
        onSelect={() => {}}
        labelMode="names"
        fretCount={12}
      />,
    );
    expect(text(container, '.key-name')).toBe('G mayor');
    expect(text(container, '.key-signature')).toBe('1 sostenido: F#');
    expect(text(container, '.key-notes')).toBe('G A B C D E F#');
    expect(text(container, '.key-relative')).toBe('E menor');
    expect(text(container, '.key-subdominant')).toBe('C mayor');
    expect(text(container, '.key-dominant')).toBe('D mayor');
    expect(container.querySelector('.key-also')).toBeNull();
  });

  it('describes E minor with the mode kept for IV and V', () => {
    const { container } = render(
      <KeyExplorer
        selection={{ position: 1, mode: 'minor' }}
        onSelect={() => {}}
        labelMode="names"
        fretCount={12}
      />,
    );
    expect(text(container, '.key-name')).toBe('E menor');
    expect(text(container, '.key-relative')).toBe('G mayor');
    expect(text(container, '.key-subdominant')).toBe('A menor');
    expect(text(container, '.key-dominant')).toBe('B menor');
  });

  it('shows the other written name at an enharmonic position', () => {
    const { container } = render(
      <KeyExplorer
        selection={{ position: 6, mode: 'major' }}
        onSelect={() => {}}
        labelMode="names"
        fretCount={12}
      />,
    );
    expect(text(container, '.key-name')).toBe('F# mayor');
    expect(text(container, '.key-also')).toBe('También se escribe Gb mayor');
    expect(text(container, '.key-notes')).toBe('F# G# A# B C# D# E#');
  });

  it('spells IV and V of F# major in sharps across the seam', () => {
    const { container } = render(
      <KeyExplorer
        selection={{ position: 6, mode: 'major' }}
        onSelect={() => {}}
        labelMode="names"
        fretCount={12}
      />,
    );
    expect(text(container, '.key-dominant')).toBe('C# mayor');
    expect(text(container, '.key-subdominant')).toBe('B mayor');
  });

  it('spells IV and V of Db major in flats across the seam', () => {
    const { container } = render(
      <KeyExplorer
        selection={{ position: 7, mode: 'major' }}
        onSelect={() => {}}
        labelMode="names"
        fretCount={12}
      />,
    );
    expect(text(container, '.key-subdominant')).toBe('Gb mayor');
    expect(text(container, '.key-dominant')).toBe('Ab mayor');
  });

  it('marks exactly the seven notes of the key, tonic as root', () => {
    const { container } = render(
      <KeyExplorer
        selection={{ position: 1, mode: 'major' }}
        onSelect={() => {}}
        labelMode="names"
        fretCount={24}
      />,
    );
    expect(dotLabels(container)).toEqual(new Set(['G', 'A', 'B', 'C', 'D', 'E', 'F#']));
    expect(dotLabels(container, '.note-dot.root text')).toEqual(new Set(['G']));
  });

  it('keeps the spelling of D# minor on the fretboard (not Eb minor)', () => {
    const { container } = render(
      <KeyExplorer
        selection={{ position: 6, mode: 'minor' }}
        onSelect={() => {}}
        labelMode="names"
        fretCount={12}
      />,
    );
    expect(dotLabels(container)).toEqual(new Set(['D#', 'E#', 'F#', 'G#', 'A#', 'B', 'C#']));
    expect(dotLabels(container, '.note-dot.root text')).toEqual(new Set(['D#']));
  });

  it('follows the label mode', () => {
    const { container } = render(
      <KeyExplorer
        selection={{ position: 1, mode: 'major' }}
        onSelect={() => {}}
        labelMode="degrees"
        fretCount={12}
      />,
    );
    expect(dotLabels(container)).toEqual(new Set(['1', '2', '3', '4', '5', '6', '7']));
  });
});

const C_MAJOR = { position: 0, mode: 'major' } as const;
const A_MINOR = { position: 0, mode: 'minor' } as const;

const renderExplorer = (
  selection: { position: number; mode: 'major' | 'minor' } = C_MAJOR,
  labelMode: 'names' | 'degrees' | 'intervals' = 'names',
) =>
  render(
    <KeyExplorer selection={selection} onSelect={() => {}} labelMode={labelMode} fretCount={12} />,
  );

describe('KeyExplorer harmony', () => {
  it('lists the seven degrees of C major with their chords', () => {
    const { container, getByLabelText } = renderExplorer();
    expect(container.querySelectorAll('.degree-table tbody tr')).toHaveLength(7);
    expect(getByLabelText('Tríada de V: G')).toBeTruthy();
    expect(getByLabelText('Séptima de V: G7')).toBeTruthy();
    expect(getByLabelText('Tríada de vii°: Bdim')).toBeTruthy();
    expect(getByLabelText('Séptima de vii°: Bm7b5')).toBeTruthy();
    const intervals = [...container.querySelectorAll('.degree-interval')].map((c) => c.textContent);
    expect(intervals).toEqual(['J1', 'M2', 'M3', 'J4', 'J5', 'M6', 'M7']);
  });

  it('lists the degrees of A minor', () => {
    const { getByLabelText, container } = renderExplorer(A_MINOR);
    expect(getByLabelText('Grado ii°')).toBeTruthy();
    expect(getByLabelText('Séptima de VII: G7')).toBeTruthy();
    const intervals = [...container.querySelectorAll('.degree-interval')].map((c) => c.textContent);
    expect(intervals).toEqual(['J1', 'M2', 'm3', 'J4', 'J5', 'm6', 'm7']);
  });

  it('shows the ideas of a degree with their reasons', () => {
    const { container, getByLabelText } = renderExplorer();
    fireEvent.click(getByLabelText('Grado V'));
    const names = [...container.querySelectorAll('.idea-name')].map((n) => n.textContent);
    expect(names).toEqual(['G7', 'Gsus4', 'Gaug', 'G9', 'G#dim7']);
    expect(container.querySelectorAll('.idea-why')).toHaveLength(5);
    expect(container.querySelector('.idea-tends')?.textContent).toBe('Tiende a: I');
  });

  it('says that a stable idea stays home', () => {
    const { container, getByLabelText } = renderExplorer();
    fireEvent.click(getByLabelText('Grado I'));
    expect(container.querySelector('.idea-tends')?.textContent).toBe('Tiende a: estable, no necesita resolver');
  });

  it('ends the ideas of degree I with the augmented tonic, which tends to IV', () => {
    const { container, getByLabelText } = renderExplorer();
    fireEvent.click(getByLabelText('Grado I'));
    const names = [...container.querySelectorAll('.idea-name')].map((n) => n.textContent);
    expect(names).toEqual(['Cmaj7', 'C6', 'C7', 'C#dim7', 'Caug']);
    const tends = [...container.querySelectorAll('.idea-tends')].map((n) => n.textContent);
    expect(tends[4]).toBe('Tiende a: IV');
  });

  it('puts a passing diminished chord last under ii, IV and V of C major, leading to the next degree', () => {
    const { container, getByLabelText } = renderExplorer();
    for (const [grade, name, tends] of [
      ['ii', 'D#dim7', 'iii'],
      ['IV', 'F#dim7', 'V'],
      ['V', 'G#dim7', 'vi'],
    ] as const) {
      fireEvent.click(getByLabelText(`Grado ${grade}`));
      const items = [...container.querySelectorAll('.degree-ideas li')];
      const last = items[items.length - 1];
      expect(last?.querySelector('.idea-name')?.textContent, grade).toBe(name);
      expect(last?.querySelector('.idea-tends')?.textContent, grade).toBe(`Tiende a: ${tends}`);
      expect(last?.querySelector('.idea-why')?.textContent, grade).toContain('de paso');
    }
  });

  it('lists the new ideas of A minor under their degrees and draws the augmented III', () => {
    const { container, getByLabelText, getByRole } = renderExplorer(A_MINOR);
    const namesAt = (grade: string) => {
      fireEvent.click(getByLabelText(`Grado ${grade}`));
      return [...container.querySelectorAll('.idea-name')].map((n) => n.textContent);
    };
    expect(namesAt('i')).toEqual(['Am7', 'Am6', 'A#dim7']);
    expect(namesAt('iv')).toEqual(['Dm7', 'D7', 'D#dim7']);
    expect(namesAt('VI')).toEqual(['Fmaj7', 'F#dim7']);
    expect(namesAt('III')).toEqual(['Cmaj7', 'C7', 'Caug', 'C#dim7']);
    fireEvent.click(getByRole('button', { name: 'IIIaug Caug' }));
    expect(dotLabels(container)).toEqual(new Set(['C', 'E', 'G#']));
    expect(dotLabels(container, '.note-dot.root text')).toEqual(new Set(['C']));
  });

  it('keeps a plain root for a passing diminished chord that would need a double sharp (F# major, ii)', () => {
    const { container, getByLabelText, getByRole } = renderExplorer({ position: 6, mode: 'major' });
    fireEvent.click(getByLabelText('Grado ii'));
    fireEvent.click(getByRole('button', { name: '#II°7 Adim7' }));
    expect(text(container, '.detail-name')).toBe('Adim7');
    expect(dotLabels(container)).toEqual(new Set(['A', 'C', 'Eb', 'Gb']));
  });

  it('draws a chosen idea on the fretboard with only its root distinct', () => {
    const { container, getByLabelText, getByRole } = renderExplorer();
    fireEvent.click(getByLabelText('Grado V'));
    fireEvent.click(getByRole('button', { name: 'Vaug Gaug' }));
    expect(dotLabels(container)).toEqual(new Set(['G', 'B', 'D#']));
    expect(dotLabels(container, '.note-dot.root text')).toEqual(new Set(['G']));
    expect(text(container, '.detail-name')).toBe('Gaug');
    const notes = [...container.querySelectorAll('.chord-detail .tone-note')].map((n) => n.textContent);
    expect(notes).toEqual(['G', 'B', 'D#']);
  });

  it('draws a diatonic triad and seventh chord', () => {
    const { container, getByLabelText } = renderExplorer();
    fireEvent.click(getByLabelText('Séptima de V: G7'));
    expect(dotLabels(container)).toEqual(new Set(['G', 'B', 'D', 'F']));
    fireEvent.click(getByLabelText('Tríada de ii: Dm'));
    expect(dotLabels(container)).toEqual(new Set(['D', 'F', 'A']));
  });

  it('labels chord tones relative to the chord root in degrees and intervals', () => {
    const degrees = renderExplorer(C_MAJOR, 'degrees');
    fireEvent.click(degrees.getByLabelText('Séptima de V: G7'));
    expect(dotLabels(degrees.container)).toEqual(new Set(['1', '3', '5', 'b7']));
    cleanup();
    const intervals = renderExplorer(C_MAJOR, 'intervals');
    fireEvent.click(intervals.getByLabelText('Séptima de V: G7'));
    expect(dotLabels(intervals.container)).toEqual(new Set(['J1', 'M3', 'J5', 'm7']));
  });

  it('goes back to the seven notes of the key', () => {
    const { container, getByLabelText, getByRole } = renderExplorer();
    fireEvent.click(getByLabelText('Tríada de V: G'));
    expect(dotLabels(container)).toEqual(new Set(['G', 'B', 'D']));
    fireEvent.click(getByRole('button', { name: 'Volver a la tonalidad' }));
    expect(dotLabels(container)).toEqual(new Set(['C', 'D', 'E', 'F', 'G', 'A', 'B']));
    expect(container.querySelector('.chord-detail')).toBeNull();
  });

  it('clears the chosen chord when the key changes', () => {
    const view = renderExplorer();
    fireEvent.click(view.getByLabelText('Tríada de V: G'));
    expect(view.container.querySelector('.chord-detail')).not.toBeNull();
    view.rerender(
      <KeyExplorer
        selection={{ position: 1, mode: 'major' }}
        onSelect={() => {}}
        labelMode="names"
        fretCount={12}
      />,
    );
    expect(view.container.querySelector('.chord-detail')).toBeNull();
    expect(dotLabels(view.container)).toEqual(new Set(['G', 'A', 'B', 'C', 'D', 'E', 'F#']));
  });

  it('does not bring the chosen chord back when returning to a previous key', () => {
    const g = { position: 1, mode: 'major' } as const;
    const d = { position: 2, mode: 'major' } as const;
    const view = renderExplorer(g);
    fireEvent.click(view.getByLabelText('Tríada de V: D'));
    expect(view.container.querySelector('.chord-detail')).not.toBeNull();
    const props = { onSelect: () => {}, labelMode: 'names', fretCount: 12 } as const;
    view.rerender(<KeyExplorer selection={d} {...props} />);
    view.rerender(<KeyExplorer selection={g} {...props} />);
    expect(view.container.querySelector('.chord-detail')).toBeNull();
    expect(view.container.querySelector('.degree-ideas')).toBeNull();
    expect(dotLabels(view.container)).toEqual(new Set(['G', 'A', 'B', 'C', 'D', 'E', 'F#']));
  });

  it('explains the dominant, the subdominant and the neighbours; the minor note only in minor', () => {
    const major = renderExplorer();
    expect(text(major.container, '.explain-dominant')).toContain('sensible');
    expect(text(major.container, '.explain-subdominant')).toContain('plagal');
    expect(text(major.container, '.explain-neighbours')).toContain('seis de las siete notas');
    expect(major.container.querySelector('.explain-minor')).toBeNull();
    cleanup();
    const minor = renderExplorer(A_MINOR);
    expect(text(minor.container, '.explain-minor')).toContain('menor natural');
  });

  it('prints the function column in Spanish', () => {
    const { container } = renderExplorer();
    const functions = [...container.querySelectorAll('.degree-function')].map((c) => c.textContent);
    expect(functions).toEqual([
      'Tónica',
      'Subdominante',
      'Tónica',
      'Subdominante',
      'Dominante',
      'Tónica',
      'Dominante',
    ]);
  });

  it('spells the hard keys correctly in the table', () => {
    const { getByLabelText } = renderExplorer({ position: 6, mode: 'major' });
    expect(getByLabelText('Tríada de vii°: E#dim')).toBeTruthy();
  });
});
