// @vitest-environment jsdom
import { cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mouseClick } from '../test/mouseClick';
import { Segmented } from './Segmented';

afterEach(cleanup);

const OPTIONS = [
  { value: 'a', label: 'Uno' },
  { value: 'b', label: 'Dos' },
  { value: 'c', label: 'Tres' },
] as const;

describe('Segmented', () => {
  it('renders a labelled radiogroup', () => {
    const { getByRole, getAllByRole } = render(
      <Segmented label="Cosas" options={OPTIONS} value="a" onChange={() => {}} />,
    );
    expect(getByRole('radiogroup', { name: 'Cosas' })).toBeTruthy();
    expect(getAllByRole('radio').map((r) => r.textContent)).toEqual(['Uno', 'Dos', 'Tres']);
  });

  it('marks the current value as checked', () => {
    const { getByRole } = render(
      <Segmented label="Cosas" options={OPTIONS} value="b" onChange={() => {}} />,
    );
    expect(getByRole('radio', { name: 'Dos' }).getAttribute('aria-checked')).toBe('true');
    expect(getByRole('radio', { name: 'Uno' }).getAttribute('aria-checked')).toBe('false');
    expect(getByRole('radio', { name: 'Dos' }).getAttribute('tabindex')).toBe('0');
    expect(getByRole('radio', { name: 'Uno' }).getAttribute('tabindex')).toBe('-1');
  });

  it('calls onChange with the clicked value', () => {
    const onChange = vi.fn();
    const { getByRole } = render(
      <Segmented label="Cosas" options={OPTIONS} value="a" onChange={onChange} />,
    );
    fireEvent.click(getByRole('radio', { name: 'Tres' }));
    expect(onChange).toHaveBeenCalledWith('c');
  });

  it('moves with arrow keys, wrapping around, and focuses the new radio', () => {
    const onChange = vi.fn();
    const { getByRole } = render(
      <Segmented label="Cosas" options={OPTIONS} value="c" onChange={onChange} />,
    );
    fireEvent.keyDown(getByRole('radio', { name: 'Tres' }), { key: 'ArrowRight' });
    expect(onChange).toHaveBeenLastCalledWith('a');
    expect(document.activeElement).toBe(getByRole('radio', { name: 'Uno' }));
    fireEvent.keyDown(getByRole('radio', { name: 'Tres' }), { key: 'ArrowLeft' });
    expect(onChange).toHaveBeenLastCalledWith('b');
    fireEvent.keyDown(getByRole('radio', { name: 'Tres' }), { key: 'ArrowDown' });
    expect(onChange).toHaveBeenLastCalledWith('a');
    fireEvent.keyDown(getByRole('radio', { name: 'Tres' }), { key: 'ArrowUp' });
    expect(onChange).toHaveBeenLastCalledWith('b');
  });

  it('shows the label as a visible caption that names the radiogroup', () => {
    const { getByText, getByRole } = render(
      <Segmented label="Cosas" options={OPTIONS} value="a" onChange={() => {}} />,
    );
    const caption = getByText('Cosas');
    expect(caption.tagName).toBe('SPAN');
    expect(getByRole('radiogroup').getAttribute('aria-labelledby')).toBe(caption.id);
    expect(getByRole('radiogroup', { name: 'Cosas' })).toBeTruthy();
  });

  it('mouse down does not take focus, and a click still selects', () => {
    const onChange = vi.fn();
    const { getByRole } = render(<Segmented label="Cosas" options={OPTIONS} value="a" onChange={onChange} />);
    const dos = getByRole('radio', { name: 'Dos' });
    // fireEvent returns false when the default action was prevented.
    expect(fireEvent.mouseDown(dos)).toBe(false);
    mouseClick(dos);
    expect(document.activeElement).not.toBe(dos);
    expect(onChange).toHaveBeenCalledWith('b');
  });
});
