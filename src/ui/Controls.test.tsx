// @vitest-environment jsdom
import { cleanup, fireEvent, render, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { FretCountControl, LabelModeControl, TheoryControls } from './Controls';

afterEach(cleanup);

describe('TheoryControls root options', () => {
  it('labels roots with the board spelling (Db, not C#)', () => {
    const { getByLabelText } = render(
      <TheoryControls
        root={0}
        onRootChange={() => {}}
        scaleId=""
        onScaleChange={() => {}}
      />,
    );
    const options = [...getByLabelText('Nota raíz').querySelectorAll('option')];
    const byValue = (v: string) => options.find((o) => o.value === v)?.textContent;
    expect(options.map((o) => o.textContent)).toContain('Db');
    expect(options.map((o) => o.textContent)).not.toContain('C#');
    expect(byValue('2')).toBe('D');
    expect(byValue('9')).toBe('A');
    expect(byValue('1')).toBe('Db');
  });

  it('keeps the Spanish labels of the scale control', () => {
    const { getByLabelText } = render(
      <TheoryControls
        root={0}
        onRootChange={() => {}}
        scaleId=""
        onScaleChange={() => {}}
      />,
    );
    const texts = [...getByLabelText('Escala').querySelectorAll('option')].map((o) => o.textContent);
    expect(texts[0]).toBe('Una sola nota (sin escala)');
    expect(texts).toContain('Menor armónica');
  });
});

describe('LabelModeControl', () => {
  it('offers the three label modes and reports changes', () => {
    const onModeChange = vi.fn();
    const { getByRole } = render(<LabelModeControl mode="names" onModeChange={onModeChange} />);
    const group = getByRole('radiogroup', { name: 'Etiquetas' });
    const radios = within(group).getAllByRole('radio');
    expect(radios.map((r) => r.textContent)).toEqual([
      'Nombres de notas',
      'Grados de la escala',
      'Intervalos',
    ]);
    expect(within(group).getByRole('radio', { name: 'Nombres de notas' }).getAttribute('aria-checked')).toBe('true');
    fireEvent.click(within(group).getByRole('radio', { name: 'Grados de la escala' }));
    expect(onModeChange).toHaveBeenCalledWith('degrees');
  });

  it('TheoryControls no longer renders Etiquetas', () => {
    const { queryByRole } = render(
      <TheoryControls
        root={0}
        onRootChange={() => {}}
        scaleId=""
        onScaleChange={() => {}}
      />,
    );
    expect(queryByRole('radiogroup', { name: 'Etiquetas' })).toBeNull();
  });
});

describe('FretCountControl', () => {
  it('offers 12 and 24 frets and reports changes', () => {
    const onFretCountChange = vi.fn();
    const { getByRole } = render(<FretCountControl fretCount={12} onFretCountChange={onFretCountChange} />);
    const group = getByRole('radiogroup', { name: 'Trastes' });
    expect(within(group).getAllByRole('radio').map((r) => r.textContent)).toEqual(['12', '24']);
    expect(within(group).getByRole('radio', { name: '12' }).getAttribute('aria-checked')).toBe('true');
    fireEvent.click(within(group).getByRole('radio', { name: '24' }));
    expect(onFretCountChange).toHaveBeenCalledWith(24);
  });
});
