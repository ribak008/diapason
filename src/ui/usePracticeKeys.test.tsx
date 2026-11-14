// @vitest-environment jsdom
import { cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { usePracticeKeys } from './usePracticeKeys';

afterEach(cleanup);

function Harness({ bindings, children }: { bindings: Record<string, () => void>; children?: React.ReactNode }) {
  usePracticeKeys(bindings);
  return <div>{children}</div>;
}

describe('usePracticeKeys', () => {
  it('runs the bound action for a key', () => {
    const run = vi.fn();
    render(<Harness bindings={{ enter: run }} />);
    fireEvent.keyDown(document.body, { key: 'Enter' });
    expect(run).toHaveBeenCalledTimes(1);
  });

  it('binds the space key and arrow keys by their lowercased names', () => {
    const space = vi.fn();
    const right = vi.fn();
    render(<Harness bindings={{ ' ': space, arrowright: right }} />);
    fireEvent.keyDown(document.body, { key: ' ' });
    fireEvent.keyDown(document.body, { key: 'ArrowRight' });
    expect(space).toHaveBeenCalledTimes(1);
    expect(right).toHaveBeenCalledTimes(1);
  });

  it('matches keys case-insensitively', () => {
    const run = vi.fn();
    render(<Harness bindings={{ q: run }} />);
    fireEvent.keyDown(document.body, { key: 'Q' });
    expect(run).toHaveBeenCalledTimes(1);
  });

  it('prevents the default action of a handled key', () => {
    render(<Harness bindings={{ ' ': () => {} }} />);
    const notCancelled = fireEvent.keyDown(document.body, { key: ' ' });
    expect(notCancelled).toBe(false);
  });

  it('ignores keys typed into inputs', () => {
    const run = vi.fn();
    const { container } = render(
      <Harness bindings={{ '1': run }}>
        <input type="number" />
      </Harness>,
    );
    fireEvent.keyDown(container.querySelector('input')!, { key: '1' });
    expect(run).not.toHaveBeenCalled();
  });

  it.each(['radio', 'checkbox'])('runs Enter from a focused %s input', (type) => {
    const run = vi.fn();
    const { container } = render(
      <Harness bindings={{ enter: run, '1': run }}>
        <input type={type} />
      </Harness>,
    );
    fireEvent.keyDown(container.querySelector('input')!, { key: 'Enter' });
    fireEvent.keyDown(container.querySelector('input')!, { key: '1' });
    expect(run).toHaveBeenCalledTimes(2);
  });

  it.each(['radio', 'checkbox'])('ignores Space and arrows on a %s input', (type) => {
    const run = vi.fn();
    const { container } = render(
      <Harness bindings={{ ' ': run, arrowleft: run, arrowright: run, arrowup: run, arrowdown: run }}>
        <input type={type} />
      </Harness>,
    );
    for (const key of [' ', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown']) {
      fireEvent.keyDown(container.querySelector('input')!, { key });
    }
    expect(run).not.toHaveBeenCalled();
  });

  it('ignores Enter on a focused button', () => {
    const run = vi.fn();
    const { container } = render(
      <Harness bindings={{ enter: run }}>
        <button type="button">Go</button>
      </Harness>,
    );
    fireEvent.keyDown(container.querySelector('button')!, { key: 'Enter' });
    expect(run).not.toHaveBeenCalled();
  });

  it('ignores keys with Ctrl held', () => {
    const run = vi.fn();
    render(<Harness bindings={{ q: run }} />);
    fireEvent.keyDown(document.body, { key: 'q', ctrlKey: true });
    expect(run).not.toHaveBeenCalled();
  });

  it('ignores events another handler already handled', () => {
    const run = vi.fn();
    const { container } = render(
      <Harness bindings={{ arrowright: run }}>
        <div role="radiogroup" tabIndex={0} onKeyDown={(e) => e.preventDefault()} />
      </Harness>,
    );
    fireEvent.keyDown(container.querySelector('[role="radiogroup"]')!, { key: 'ArrowRight' });
    expect(run).not.toHaveBeenCalled();
  });

  it('ignores auto-repeated keys', () => {
    const run = vi.fn();
    render(<Harness bindings={{ enter: run }} />);
    fireEvent.keyDown(document.body, { key: 'Enter', repeat: true });
    expect(run).not.toHaveBeenCalled();
  });

  it('uses the latest bindings after a rerender', () => {
    const first = vi.fn();
    const second = vi.fn();
    const { rerender } = render(<Harness bindings={{ q: first }} />);
    rerender(<Harness bindings={{ q: second }} />);
    fireEvent.keyDown(document.body, { key: 'q' });
    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledTimes(1);
  });

  it('removes the listener on unmount', () => {
    const run = vi.fn();
    const { unmount } = render(<Harness bindings={{ q: run }} />);
    unmount();
    fireEvent.keyDown(document.body, { key: 'q' });
    expect(run).not.toHaveBeenCalled();
  });
});
