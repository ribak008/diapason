// @vitest-environment jsdom
import { cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { LabelModeControl, TheoryControls } from './Controls';

afterEach(cleanup);

describe('TheoryControls root options', () => {
  it('labels roots with the board spelling (Db, not C#)', () => {
    const { getByLabelText } = render(
      <TheoryControls
        root={0}
        onRootChange={() => {}}
        scaleId=""
        onScaleChange={() => {}}
        mode="names"
        onModeChange={() => {}}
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

  it('shows the Spanish option labels for the labels control', () => {
    const { getByLabelText } = render(
      <TheoryControls
        root={0}
        onRootChange={() => {}}
        scaleId=""
        onScaleChange={() => {}}
        mode="names"
        onModeChange={() => {}}
      />,
    );
    const texts = (label: string) =>
      [...getByLabelText(label).querySelectorAll('option')].map((o) => o.textContent);
    expect(texts('Etiquetas')).toEqual(['Nombres de notas', 'Grados de la escala', 'Intervalos']);
    expect(texts('Escala')[0]).toBe('Una sola nota (sin escala)');
    expect(texts('Escala')).toContain('Menor armónica');
  });
});

describe('LabelModeControl', () => {
  it('offers the three label modes and reports changes', () => {
    const onModeChange = vi.fn();
    const { getByLabelText } = render(<LabelModeControl mode="names" onModeChange={onModeChange} />);
    const select = getByLabelText('Etiquetas') as HTMLSelectElement;
    expect([...select.querySelectorAll('option')].map((o) => o.value)).toEqual([
      'names',
      'degrees',
      'intervals',
    ]);
    expect(select.value).toBe('names');
    fireEvent.change(select, { target: { value: 'degrees' } });
    expect(onModeChange).toHaveBeenCalledWith('degrees');
  });

  it('is still part of TheoryControls', () => {
    const { getByLabelText } = render(
      <TheoryControls
        root={0}
        onRootChange={() => {}}
        scaleId=""
        onScaleChange={() => {}}
        mode="intervals"
        onModeChange={() => {}}
      />,
    );
    expect((getByLabelText('Etiquetas') as HTMLSelectElement).value).toBe('intervals');
  });
});
