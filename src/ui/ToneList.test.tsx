// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { NO_EXTENSIONS, buildExtendedChord } from '../core/extensions';
import { buildChord } from '../core/harmony';
import { ToneList } from './ToneList';

afterEach(cleanup);

describe('ToneList', () => {
  it('renders one row per tone with note, degree and interval', () => {
    const chord = buildChord('G', 'aug');
    const { container, getByLabelText } = render(<ToneList name={chord.name} tones={chord.tones} />);
    expect(getByLabelText('Notas de Gaug')).toBeTruthy();
    const rows = [...container.querySelectorAll('.chord-tone')];
    expect(rows).toHaveLength(3);
    expect(rows.map((r) => r.querySelector('.tone-note')?.textContent)).toEqual(['G', 'B', 'D#']);
    expect(rows.map((r) => r.querySelector('.tone-degree')?.textContent)).toEqual(['1', '3', '#5']);
    expect(rows.map((r) => r.querySelector('.tone-interval')?.textContent)).toEqual([
      'J1',
      'M3',
      'aug5',
    ]);
  });

  it('renders every tone, one row each, when two tones share a pitch class', () => {
    const chord = buildExtendedChord('C', 'min', { ...NO_EXTENSIONS, ninth: 'sharp' }); // Eb and D# are the same key
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    try {
      const { container } = render(<ToneList name={chord.name} tones={chord.tones} />);
      const rows = [...container.querySelectorAll('.chord-tone')];
      expect(rows.map((r) => r.querySelector('.tone-note')?.textContent)).toEqual(['C', 'Eb', 'G', 'D#']);
      expect(error).not.toHaveBeenCalled();
    } finally {
      error.mockRestore();
    }
  });
});
