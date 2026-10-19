// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/react';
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
    expect(text(container, '.key-name')).toBe('G major');
    expect(text(container, '.key-signature')).toBe('1 sharp: F#');
    expect(text(container, '.key-notes')).toBe('G A B C D E F#');
    expect(text(container, '.key-relative')).toBe('E minor');
    expect(text(container, '.key-subdominant')).toBe('C major');
    expect(text(container, '.key-dominant')).toBe('D major');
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
    expect(text(container, '.key-name')).toBe('E minor');
    expect(text(container, '.key-relative')).toBe('G major');
    expect(text(container, '.key-subdominant')).toBe('A minor');
    expect(text(container, '.key-dominant')).toBe('B minor');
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
    expect(text(container, '.key-name')).toBe('F# major');
    expect(text(container, '.key-also')).toBe('Also written as Gb major');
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
    expect(text(container, '.key-dominant')).toBe('C# major');
    expect(text(container, '.key-subdominant')).toBe('B major');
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
    expect(text(container, '.key-subdominant')).toBe('Gb major');
    expect(text(container, '.key-dominant')).toBe('Ab major');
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
