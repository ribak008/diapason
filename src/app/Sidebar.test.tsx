// @vitest-environment jsdom
import { cleanup, fireEvent, render, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Tab } from './App';
import { NAV_GROUPS, Sidebar, usesFrets, usesLabels } from './Sidebar';

afterEach(cleanup);

const TAB_NAMES = [
  'Notas y escalas',
  'Tonalidad',
  'Tríadas',
  'Constructor de acordes',
  'Detector de acordes',
  'Marcar tríadas',
  'Reconocer tríadas',
  'Intervalos',
  'Conducción de voces',
  'Afinador',
];

function renderSidebar(tab: Tab = 'notes', onTabChange: (tab: Tab) => void = () => {}) {
  return render(
    <Sidebar
      tab={tab}
      onTabChange={onTabChange}
      labelMode="names"
      onLabelModeChange={() => {}}
      fretCount={12}
      onFretCountChange={() => {}}
    />,
  );
}

describe('Sidebar', () => {
  it('groups the tabs under Explorar, Practicar and Herramientas', () => {
    const { container, getAllByRole } = renderSidebar();
    expect([...container.querySelectorAll('.group-label')].map((l) => l.textContent)).toEqual([
      'Explorar',
      'Practicar',
      'Herramientas',
    ]);
    expect(NAV_GROUPS.map((g) => g.label)).toEqual(['Explorar', 'Practicar', 'Herramientas']);
    expect(NAV_GROUPS.map((g) => g.items.length)).toEqual([5, 4, 1]);
    expect(getAllByRole('tab').map((t) => t.textContent)).toEqual(TAB_NAMES);
  });

  it('is a vertical tablist', () => {
    const { getByRole } = renderSidebar('triads');
    expect(getByRole('tablist').getAttribute('aria-orientation')).toBe('vertical');
    expect(getByRole('tab', { name: 'Tríadas' }).getAttribute('aria-selected')).toBe('true');
    expect(getByRole('tab', { name: 'Notas y escalas' }).getAttribute('aria-selected')).toBe('false');
  });

  it('calls onTabChange with the clicked tab', () => {
    const onTabChange = vi.fn();
    const { getByRole } = renderSidebar('notes', onTabChange);
    fireEvent.click(getByRole('tab', { name: 'Marcar tríadas' }));
    expect(onTabChange).toHaveBeenCalledWith('practice');
  });

  it('mouse down on a tab does not take focus', () => {
    const { getByRole } = renderSidebar();
    expect(fireEvent.mouseDown(getByRole('tab', { name: 'Marcar tríadas' }))).toBe(false);
  });

  it('shows only the settings the current tab uses', () => {
    const settings = (tab: Tab) => {
      const { queryByRole, unmount } = renderSidebar(tab);
      const shown = {
        labels: queryByRole('radiogroup', { name: 'Etiquetas' }) !== null,
        frets: queryByRole('radiogroup', { name: 'Trastes' }) !== null,
      };
      unmount();
      return shown;
    };
    expect(settings('chords')).toEqual({ labels: false, frets: true });
    expect(settings('intervals')).toEqual({ labels: false, frets: false });
    expect(settings('recognition')).toEqual({ labels: true, frets: true });
  });

  it('names every tab by its visible text', () => {
    const { getAllByRole, getByRole } = renderSidebar();
    for (const name of TAB_NAMES) expect(getByRole('tab', { name })).toBeDefined();
    expect(getAllByRole('tab').map((t) => t.textContent)).toEqual(TAB_NAMES);
    for (const tab of getAllByRole('tab')) {
      expect(tab.hasAttribute('aria-label')).toBe(false);
      expect(within(tab).getByText(tab.textContent ?? '').className).toBe('nav-name');
      expect(tab.querySelector('svg')?.getAttribute('aria-hidden')).toBe('true');
    }
  });
});

describe('tab settings', () => {
  const ALL: Tab[] = ['notes', 'chords', 'key', 'practice', 'recognition', 'triads', 'builder', 'intervals', 'voices', 'tuner'];

  it('uses the labels everywhere but in the chord detector, the intervals and the tuner', () => {
    expect(ALL.filter(usesLabels)).toEqual(['notes', 'key', 'practice', 'recognition', 'triads', 'builder', 'voices']);
  });

  it('uses the fret count everywhere but in the intervals and the tuner', () => {
    expect(ALL.filter((t) => !usesFrets(t))).toEqual(['intervals', 'tuner']);
  });
});
