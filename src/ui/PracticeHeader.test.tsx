// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { PracticeHeader } from './PracticeHeader';

afterEach(cleanup);

describe('PracticeHeader', () => {
  it('renders the title as a heading', () => {
    render(<PracticeHeader title="Marcar tríadas" />);
    expect(screen.getByRole('heading', { level: 2, name: 'Marcar tríadas' })).toBeTruthy();
  });

  it('shows Aciertos: N de M', () => {
    const { container } = render(<PracticeHeader title="T" score={{ correct: 3, total: 4 }} />);
    expect(container.querySelector('.practice-score')?.textContent).toBe('Aciertos: 3 de 4');
  });

  it('sets the ring ratio', () => {
    const { container, rerender } = render(<PracticeHeader title="T" score={{ correct: 3, total: 4 }} />);
    const ring = () => container.querySelector<HTMLElement>('.score-ring')!;
    expect(ring().style.getPropertyValue('--ratio')).toBe('0.75');
    expect(ring().getAttribute('aria-hidden')).toBe('true');
    rerender(<PracticeHeader title="T" score={{ correct: 0, total: 0 }} />);
    expect(ring().style.getPropertyValue('--ratio')).toBe('0');
  });

  it('shows the streak', () => {
    const { container } = render(<PracticeHeader title="T" score={{ correct: 2, total: 2 }} streak={2} />);
    expect(container.querySelector('.streak')?.textContent).toBe('Racha: 2');
  });

  it('bumps the streak only after it grows', () => {
    const score = { correct: 1, total: 1 };
    const { container, rerender } = render(<PracticeHeader title="T" score={score} streak={1} />);
    const streak = () => container.querySelector('.streak')!;
    expect(streak().classList.contains('is-bumped')).toBe(false);
    rerender(<PracticeHeader title="T" score={score} streak={2} />);
    expect(streak().classList.contains('is-bumped')).toBe(true);
    rerender(<PracticeHeader title="T" score={score} streak={0} />);
    expect(streak().classList.contains('is-bumped')).toBe(false);
  });

  it('renders no score when none is given', () => {
    const { container } = render(<PracticeHeader title="T" />);
    expect(container.querySelector('.score-ring')).toBeNull();
    expect(container.querySelector('.practice-score')).toBeNull();
    expect(container.querySelector('.streak')).toBeNull();
  });

  it('renders no svg', () => {
    const { container } = render(<PracticeHeader title="T" score={{ correct: 1, total: 2 }} streak={1} />);
    expect(container.querySelector('svg')).toBeNull();
  });
});
