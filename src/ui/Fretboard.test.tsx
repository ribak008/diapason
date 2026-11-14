// @vitest-environment jsdom
import { cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Fretboard } from './Fretboard';
import { fretLineX, noteCenterX, stringY } from './geometry';
import { TAG_CHAR_WIDTH, TAG_ROW_HEIGHT } from './tagLayout';

afterEach(cleanup);

describe('Fretboard', () => {
  it('draws the fret markers as lightning bolts, two at the double markers', () => {
    const { container } = render(<Fretboard fretCount={24} highlights={[]} />);
    expect(container.querySelectorAll('circle.inlay, .inlay circle')).toHaveLength(0);
    const bolts = [...container.querySelectorAll('path.inlay')];
    expect(bolts).toHaveLength(8 + 2 * 2);
    for (const bolt of bolts) {
      expect(bolt.getAttribute('aria-hidden')).toBe('true');
      expect(bolt.textContent).toBe('');
    }
    const positions = bolts.map((bolt) => bolt.getAttribute('transform'));
    const lineX = (fret: number) => fretLineX(fret, 24, 1000);
    const x12 = (lineX(11) + lineX(12)) / 2;
    expect(positions).toContain(`translate(${x12} 37.5)`);
    expect(positions).toContain(`translate(${x12} 112.5)`);
    expect(positions).toContain(`translate(${(lineX(2) + lineX(3)) / 2} 75)`);
  });

  it('renders fret numbers 1..fretCount', () => {
    const { container, rerender } = render(<Fretboard fretCount={24} highlights={[]} />);
    expect(container.querySelectorAll('.fret-number')).toHaveLength(24);
    rerender(<Fretboard fretCount={12} highlights={[]} />);
    expect(container.querySelectorAll('.fret-number')).toHaveLength(12);
  });

  it('places fret numbers below the pink ring of the lowest string and inside the viewBox', () => {
    const { container } = render(<Fretboard fretCount={12} highlights={[]} />);
    const boardHeight = 150;
    const numberY = Number(container.querySelector('.fret-number')!.getAttribute('y'));
    expect(numberY).toBe(boardHeight + 14 + 18);
    const [, minY = 0, , height = 0] = container
      .querySelector('svg')!
      .getAttribute('viewBox')!
      .split(' ')
      .map(Number);
    expect(minY + height).toBeGreaterThanOrEqual(numberY + 4);
  });

  it('draws one marker label per highlighted position', () => {
    const { container, getByText } = render(
      <Fretboard
        fretCount={12}
        highlights={[
          { string: 1, fret: 5, label: 'D', role: 'root' },
          { string: 2, fret: 7, label: 'A', role: 'other' },
        ]}
      />,
    );
    expect(container.querySelectorAll('.note-dot')).toHaveLength(2);
    expect(container.querySelectorAll('.note-dot.root')).toHaveLength(1);
    expect(getByText('D')).toBeTruthy();
  });

  it('calls onPositionClick with string index and fret', () => {
    const onClick = vi.fn();
    const { getByLabelText } = render(
      <Fretboard fretCount={12} highlights={[]} onPositionClick={onClick} />,
    );
    fireEvent.click(getByLabelText('Cuerda 2 (B), traste 3'));
    expect(onClick).toHaveBeenCalledWith(4, 3);
    fireEvent.click(getByLabelText('Cuerda 1 (E), al aire'));
    expect(onClick).toHaveBeenCalledWith(5, 0);
  });

  it('shows open / muted indicators in the open column', () => {
    const { container } = render(
      <Fretboard
        fretCount={12}
        highlights={[]}
        openMarks={['open', 'muted', 'unset', 'unset', 'unset', 'unset']}
      />,
    );
    expect(container.querySelectorAll('.open-mark.open')).toHaveLength(1);
    expect(container.querySelectorAll('.open-mark.muted')).toHaveLength(1);
  });

  it('renders no hit targets without a click handler', () => {
    const { container } = render(<Fretboard fretCount={12} highlights={[]} />);
    expect(container.querySelectorAll('[role="button"]')).toHaveLength(0);
  });

  it('does not offer hit targets beyond the shown frets', () => {
    const { queryByLabelText } = render(
      <Fretboard fretCount={12} highlights={[]} onPositionClick={() => {}} />,
    );
    expect(queryByLabelText('Cuerda 6 (E), traste 12')).not.toBeNull();
    expect(queryByLabelText('Cuerda 6 (E), traste 13')).toBeNull();
  });

  it('activates a hit target with Enter and Space', () => {
    const onClick = vi.fn();
    const { getByLabelText } = render(
      <Fretboard fretCount={12} highlights={[]} onPositionClick={onClick} />,
    );
    const target = getByLabelText('Cuerda 5 (A), traste 5');
    fireEvent.keyDown(target, { key: 'Enter' });
    fireEvent.keyDown(target, { key: ' ' });
    expect(onClick).toHaveBeenCalledTimes(2);
    expect(onClick).toHaveBeenCalledWith(1, 5);
  });

  it('numbers the strings the guitarist way: string 1 is the highest-pitched', () => {
    const onClick = vi.fn();
    const { getByLabelText } = render(
      <Fretboard fretCount={12} highlights={[]} onPositionClick={onClick} />,
    );
    const openNotes = ['E', 'A', 'D', 'G', 'B', 'E']; // index 0 = lowest string
    openNotes.forEach((note, index) => {
      fireEvent.click(getByLabelText(`Cuerda ${6 - index} (${note}), al aire`));
      expect(onClick).toHaveBeenLastCalledWith(index, 0);
    });
    fireEvent.click(getByLabelText('Cuerda 1 (E), traste 12'));
    expect(onClick).toHaveBeenLastCalledWith(5, 12);
  });

  it('draws a ring only on marked highlights and leaves dots and labels as they are', () => {
    const { container } = render(
      <Fretboard
        fretCount={12}
        highlights={[
          { string: 1, fret: 5, label: 'D', role: 'root', marked: true },
          { string: 2, fret: 7, label: 'A', role: 'other' },
          { string: 3, fret: 2, label: 'F#', role: 'other', marked: false },
        ]}
      />,
    );
    expect(container.querySelectorAll('.note-dot')).toHaveLength(3);
    expect(container.querySelectorAll('.note-dot.root')).toHaveLength(1);
    expect([...container.querySelectorAll('.note-dot text')].map((t) => t.textContent)).toEqual(['D', 'A', 'F#']);
    const rings = container.querySelectorAll('.note-ring');
    expect(rings).toHaveLength(1);
    expect(rings[0]?.parentElement?.classList.contains('root')).toBe(true);
  });

  it('centres the ring on its dot, with a larger radius, between the dot and the label', () => {
    const { container } = render(
      <Fretboard fretCount={12} highlights={[{ string: 4, fret: 0, label: 'B', role: 'other', marked: true }]} />,
    );
    const group = container.querySelector('.note-dot') as Element;
    const [dot, ring, label] = [...group.children];
    expect(dot?.tagName).toBe('circle');
    expect(dot?.classList.contains('note-ring')).toBe(false);
    expect(ring?.classList.contains('note-ring')).toBe(true);
    expect(label?.tagName).toBe('text');
    expect(ring?.getAttribute('cx')).toBe(dot?.getAttribute('cx'));
    expect(ring?.getAttribute('cy')).toBe(dot?.getAttribute('cy'));
    expect(Number(ring?.getAttribute('r'))).toBeGreaterThan(Number(dot?.getAttribute('r')));
  });

  it('draws no ring when no highlight is marked', () => {
    const { container } = render(
      <Fretboard fretCount={24} highlights={[{ string: 0, fret: 3, label: 'G', role: 'root' }]} />,
    );
    expect(container.querySelectorAll('.note-ring')).toHaveLength(0);
  });
});

describe('Fretboard structure', () => {
  const strings = (container: HTMLElement) =>
    [1, 2, 3, 4, 5, 6].map((n) => container.querySelector(`line.string-line[data-string="${n}"]`) as Element);

  it('thickens the strings from string 1 to string 6', () => {
    const { container } = render(<Fretboard fretCount={12} highlights={[]} />);
    const widths = strings(container).map((line) => Number(line.getAttribute('stroke-width')));
    for (let i = 1; i < widths.length; i++) expect(widths[i]).toBeGreaterThan(widths[i - 1] as number);
    expect(widths[0]).toBe(1);
    expect(widths[5]).toBeCloseTo(3.25);
  });

  it('marks strings 4 to 6 as wound', () => {
    const { container } = render(<Fretboard fretCount={12} highlights={[]} />);
    const wound = strings(container).map((line) => line.classList.contains('wound'));
    expect(wound).toEqual([false, false, false, true, true, true]);
  });

  it('emphasizes only the octave frets', () => {
    const octaves = (container: HTMLElement) => ({
      lines: [...container.querySelectorAll('line.fret-line.octave')].map((l) => l.getAttribute('x1')),
      numbers: [...container.querySelectorAll('text.fret-number.octave')].map((t) => t.textContent),
    });
    const twelve = render(<Fretboard fretCount={12} highlights={[]} />);
    expect(octaves(twelve.container).numbers).toEqual(['12']);
    expect(octaves(twelve.container).lines).toEqual([String(fretLineX(12, 12, 1000))]);
    cleanup();
    const twentyFour = render(<Fretboard fretCount={24} highlights={[]} />);
    expect(octaves(twentyFour.container).numbers).toEqual(['12', '24']);
    expect(octaves(twentyFour.container).lines).toEqual([
      String(fretLineX(12, 24, 1000)),
      String(fretLineX(24, 24, 1000)),
    ]);
  });

  it('draws larger dots', () => {
    const { container } = render(
      <Fretboard
        fretCount={12}
        highlights={[{ string: 1, fret: 5, label: 'D', role: 'root', marked: true }]}
        ghosts={[{ string: 2, fret: 3 }]}
      />,
    );
    expect(container.querySelector('.note-dot > circle:not(.note-ring)')?.getAttribute('r')).toBe('13');
    expect(container.querySelector('.note-ring')?.getAttribute('r')).toBe('14');
    expect(container.querySelector('.ghost-dot')?.getAttribute('r')).toBe('13');
  });

  it('keeps the lowest ring clear of the fret numbers', () => {
    const { container } = render(
      <Fretboard fretCount={12} highlights={[{ string: 0, fret: 3, label: 'G', role: 'root', marked: true }]} />,
    );
    const numberY = Number(container.querySelector('.fret-number')!.getAttribute('y'));
    const ringR = Number(container.querySelector('.note-ring')!.getAttribute('r'));
    const lowestStringY = stringY(0, 6, 150);
    // numberY is the text baseline; the digits rise about 9 above it.
    expect(numberY - 9 - (lowestStringY + ringR + 1)).toBeGreaterThanOrEqual(4);
  });

  it('rings on adjacent strings do not overlap', () => {
    const RING_STROKE = 2; // keep in sync with .note-ring stroke-width in styles.css
    const { container } = render(
      <Fretboard fretCount={12} highlights={[{ string: 0, fret: 3, label: 'G', role: 'root', marked: true }]} />,
    );
    const ringR = Number(container.querySelector('.note-ring')!.getAttribute('r'));
    const spacing = stringY(0, 6, 150) - stringY(1, 6, 150);
    expect(2 * (ringR + RING_STROKE / 2)).toBeLessThanOrEqual(Math.abs(spacing));
  });

  it('keeps open marks left of the nut', () => {
    const { container } = render(
      <Fretboard fretCount={12} highlights={[]} openMarks={['open', 'muted', 'unset', 'unset', 'unset', 'unset']} />,
    );
    const nutX = fretLineX(0, 12, 1000);
    const circle = container.querySelector('circle.open-mark')!;
    const cross = container.querySelector('text.open-mark')!;
    expect(Number(circle.getAttribute('cx')) + Number(circle.getAttribute('r'))).toBeLessThan(nutX);
    expect(Number(cross.getAttribute('x'))).toBeLessThan(nutX);
  });
});

describe('Fretboard hit targets', () => {
  it('mouse down on a position does not take focus, keyboard focus still works', () => {
    const { container } = render(<Fretboard fretCount={12} highlights={[]} onPositionClick={() => {}} />);
    const hit = container.querySelector('.hit') as SVGElement;
    expect(fireEvent.mouseDown(hit)).toBe(false);
    hit.focus();
    expect(document.activeElement).toBe(hit);
  });
});

describe('Fretboard shapes', () => {
  const BOARD_WIDTH = 1000; // mirrors Fretboard.tsx
  const BOARD_HEIGHT = 150;
  const STRING_COUNT = 6;
  const ROOT_SHAPE = {
    label: 'Posición fundamental',
    positions: [
      { string: 0, fret: 8 },
      { string: 1, fret: 7 },
      { string: 2, fret: 5 },
    ],
  };
  const FIRST_SHAPE = {
    label: 'Primera inversión',
    positions: [
      { string: 0, fret: 12 },
      { string: 1, fret: 10 },
      { string: 2, fret: 10 },
    ],
  };
  const numbersIn = (path: string | null) => (path?.match(/-?\d+(?:\.\d+)?/g) ?? []).map(Number);
  const viewBoxOf = (container: HTMLElement) =>
    (container.querySelector('svg')?.getAttribute('viewBox') ?? '').split(' ').map(Number);
  const tagsOf = (container: HTMLElement) =>
    [...container.querySelectorAll('.shape-tag')].map((tag) => ({
      text: tag.textContent ?? '',
      x: Number(tag.getAttribute('x')),
      y: Number(tag.getAttribute('y')),
    }));

  it('draws no outline and no tag without shapes', () => {
    const { container } = render(<Fretboard fretCount={12} highlights={[{ string: 0, fret: 8, label: 'C', role: 'root' }]} />);
    expect(container.querySelectorAll('.shape-outline')).toHaveLength(0);
    expect(container.querySelectorAll('.shape-tag')).toHaveLength(0);
  });

  it('puts a decorative star before the label of a starred shape and leaves the label text alone', () => {
    const { container } = render(
      <Fretboard fretCount={12} highlights={[]} shapes={[{ ...ROOT_SHAPE, starred: true }, FIRST_SHAPE]} />,
    );
    const [rootTag, firstTag] = [...container.querySelectorAll('.shape-tag')];
    const stars = rootTag?.querySelectorAll('.shape-star') ?? [];
    expect(stars).toHaveLength(1);
    expect(stars[0]?.getAttribute('aria-hidden')).toBe('true');
    expect(stars[0]?.textContent).toBe('★ ');
    expect(rootTag?.textContent).toBe('★ Posición fundamental');
    expect(rootTag?.lastChild?.textContent).toBe('Posición fundamental');
    expect(firstTag?.querySelectorAll('.shape-star')).toHaveLength(0);
    expect(container.querySelectorAll('.shape-star')).toHaveLength(1);
  });

  it('draws one outline and one tag per shape, with the given labels', () => {
    const { container } = render(<Fretboard fretCount={12} highlights={[]} shapes={[ROOT_SHAPE, FIRST_SHAPE]} />);
    expect(container.querySelectorAll('.shape-outline')).toHaveLength(2);
    expect(tagsOf(container).map((tag) => tag.text)).toEqual(['Posición fundamental', 'Primera inversión']);
  });

  it('runs each outline through the three dot centres, lowest string first, without a fill', () => {
    const { container } = render(<Fretboard fretCount={12} highlights={[]} shapes={[ROOT_SHAPE]} />);
    const outline = container.querySelector('.shape-outline') as Element;
    expect(outline.tagName).toBe('path');
    expect(outline.getAttribute('fill')).toBe('none');
    expect(outline.getAttribute('d')?.startsWith('M')).toBe(true);
    expect(numbersIn(outline.getAttribute('d'))).toEqual(
      ROOT_SHAPE.positions.flatMap(({ string, fret }) => [
        noteCenterX(fret, 12, BOARD_WIDTH),
        stringY(string, STRING_COUNT, BOARD_HEIGHT),
      ]),
    );
  });

  it('draws the outlines under the dots and leaves the dots as they are', () => {
    const highlights = [
      { string: 0, fret: 8, label: 'C', role: 'root' as const },
      { string: 1, fret: 7, label: 'E', role: 'other' as const },
      { string: 2, fret: 5, label: 'G', role: 'other' as const },
    ];
    const { container } = render(<Fretboard fretCount={12} highlights={highlights} shapes={[ROOT_SHAPE]} />);
    const outline = container.querySelector('.shape-outline') as Element;
    const dots = [...container.querySelectorAll('.note-dot')];
    expect(dots).toHaveLength(3);
    for (const dot of dots) {
      expect(outline.compareDocumentPosition(dot) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    }
    expect(container.querySelectorAll('.note-dot.root')).toHaveLength(1);
    expect(dots.map((dot) => dot.querySelector('text')?.textContent)).toEqual(['C', 'E', 'G']);
    expect(container.querySelectorAll('.note-ring')).toHaveLength(0);
  });

  it('puts each tag above the highest string of its shape', () => {
    const lowStrings = render(<Fretboard fretCount={12} highlights={[]} shapes={[ROOT_SHAPE]} />);
    const [low] = tagsOf(lowStrings.container);
    expect(low?.y).toBe(stringY(2, STRING_COUNT, BOARD_HEIGHT) - 24);
    cleanup();
    const highStrings = render(
      <Fretboard
        fretCount={12}
        highlights={[]}
        shapes={[{ label: 'Segunda inversión', positions: [{ string: 3, fret: 0 }, { string: 4, fret: 1 }, { string: 5, fret: 0 }] }]}
      />,
    );
    const [high] = tagsOf(highStrings.container);
    expect(high?.y).toBe(-24);
  });

  it('reserves room above the board for the tags only when shapes are given', () => {
    const without = render(<Fretboard fretCount={12} highlights={[]} />);
    const withoutBox = viewBoxOf(without.container);
    cleanup();
    const withEmpty = render(<Fretboard fretCount={12} highlights={[]} shapes={[]} />);
    const withBox = viewBoxOf(withEmpty.container);
    expect(withBox[1]).toBeLessThan(withoutBox[1] as number);
    expect(withBox[3]).toBeGreaterThan(withoutBox[3] as number);
    // The tag row on the top string stays inside the drawing: its text is about 11 units high.
    expect(-(withBox[1] as number)).toBeGreaterThanOrEqual(24 + TAG_ROW_HEIGHT + 6);
  });

  it('keeps a tag that sits at the nut or at the last fret inside the drawing', () => {
    const atNut = { label: 'Posición fundamental', positions: [{ string: 0, fret: 0 }, { string: 1, fret: 0 }, { string: 2, fret: 0 }] };
    const atEnd = { label: 'Segunda inversión', positions: [{ string: 0, fret: 12 }, { string: 1, fret: 12 }, { string: 2, fret: 12 }] };
    const { container } = render(<Fretboard fretCount={12} highlights={[]} shapes={[atNut, atEnd]} />);
    const [minX, , width] = viewBoxOf(container) as [number, number, number];
    const [first, second] = tagsOf(container);
    expect((first?.x as number) - (atNut.label.length * TAG_CHAR_WIDTH) / 2).toBeGreaterThanOrEqual(minX);
    expect((second?.x as number) + (atEnd.label.length * TAG_CHAR_WIDTH) / 2).toBeLessThanOrEqual(minX + width);
  });

  it('stacks tags that would touch on a second row, and never overlaps two tags on one row', () => {
    // C major on strings 6-5-4 with 24 frets: the tags of neighbouring inversions sit close together.
    const shape = (label: string, ...frets: number[]) => ({
      label,
      positions: frets.map((fret, string) => ({ string, fret })),
    });
    const shapes = [
      shape('Posición fundamental', 8, 7, 5),
      shape('Posición fundamental', 20, 19, 17),
      shape('Primera inversión', 12, 10, 10),
      shape('Primera inversión', 24, 22, 22),
      shape('Segunda inversión', 3, 3, 2),
      shape('Segunda inversión', 15, 15, 14),
    ];
    const { container } = render(<Fretboard fretCount={24} highlights={[]} shapes={shapes} />);
    const tags = tagsOf(container);
    expect(tags).toHaveLength(6);
    expect(new Set(tags.map((tag) => tag.y)).size).toBe(2);
    expect(Math.abs(tags[0]!.y - tags.find((tag) => tag.y !== tags[0]!.y)!.y)).toBe(TAG_ROW_HEIGHT);
    for (const a of tags) {
      for (const b of tags) {
        if (a === b || a.y !== b.y) continue;
        expect(Math.abs(a.x - b.x), `${a.text} / ${b.text}`).toBeGreaterThanOrEqual(
          ((a.text.length + b.text.length) * TAG_CHAR_WIDTH) / 2,
        );
      }
    }
  });

  it('draws ghost dots as dashed circles without labels', () => {
    const { container } = render(<Fretboard fretCount={12} highlights={[]} ghosts={[{ string: 3, fret: 9 }]} />);
    expect(container.querySelectorAll('.ghost-dot')).toHaveLength(1);
    expect(container.querySelectorAll('.note-dot')).toHaveLength(0);
  });

  it('adds the variant to the dot class', () => {
    const { container } = render(
      <Fretboard fretCount={12} highlights={[{ string: 3, fret: 9, label: 'E', role: 'other', variant: 'recommended' }]} />,
    );
    expect(container.querySelector('.note-dot')?.getAttribute('class')).toBe('note-dot other recommended');
  });
});
