// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { FeedbackBanner } from './FeedbackBanner';

afterEach(cleanup);

describe('FeedbackBanner', () => {
  it('is a status region with the tone class', () => {
    render(<FeedbackBanner tone="incorrect">Mal.</FeedbackBanner>);
    const banner = screen.getByRole('status');
    expect(banner.classList.contains('feedback')).toBe(true);
    expect(banner.classList.contains('feedback-incorrect')).toBe(true);
  });

  it('keeps the children text exactly', () => {
    render(<FeedbackBanner tone="correct">Correcto.</FeedbackBanner>);
    expect(screen.getByRole('status').textContent).toBe('Correcto.');
  });

  it('adds a custom className', () => {
    render(<FeedbackBanner tone="neutral" className="recognition-feedback">x</FeedbackBanner>);
    expect(screen.getByRole('status').classList.contains('recognition-feedback')).toBe(true);
  });
});
