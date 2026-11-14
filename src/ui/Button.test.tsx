// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { Button, Pill } from './Button';

afterEach(cleanup);

describe('Button', () => {
  it('defaults to a secondary button', () => {
    render(<Button>Go</Button>);
    const button = screen.getByRole('button', { name: 'Go' });
    expect(button.getAttribute('type')).toBe('button');
    expect(button.className).toBe('btn btn-secondary');
  });

  it('applies the variant class', () => {
    render(<Button variant="primary">Go</Button>);
    expect(screen.getByRole('button').classList.contains('btn-primary')).toBe(true);
  });

  it('keeps an extra className', () => {
    render(<Button variant="ghost" className="extra">Go</Button>);
    const { classList } = screen.getByRole('button');
    expect(classList.contains('btn')).toBe(true);
    expect(classList.contains('btn-ghost')).toBe(true);
    expect(classList.contains('extra')).toBe(true);
  });
});

describe('Pill', () => {
  it('reflects pressed in aria-pressed', () => {
    render(
      <>
        <Pill pressed>On</Pill>
        <Pill pressed={false}>Off</Pill>
      </>,
    );
    expect(screen.getByRole('button', { name: 'On' }).getAttribute('aria-pressed')).toBe('true');
    expect(screen.getByRole('button', { name: 'Off' }).getAttribute('aria-pressed')).toBe('false');
    expect(screen.getByRole('button', { name: 'On' }).classList.contains('pill')).toBe(true);
  });
});
