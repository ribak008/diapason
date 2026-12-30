import type { Tab } from './App';

function Icon({ children }: { children: React.ReactNode }): React.JSX.Element {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true" focusable="false">
      {children}
    </svg>
  );
}

/** Small line icons for the sidebar, one per tab (most paths from design/mockup-v1.html). */
export const NAV_ICONS: Record<Tab, React.JSX.Element> = {
  notes: (
    <Icon>
      <circle cx="8" cy="18" r="3" />
      <path d="M11 18V5l9-2v12" />
      <circle cx="17" cy="15" r="3" />
    </Icon>
  ),
  key: (
    <Icon>
      <circle cx="12" cy="12" r="9" />
      <circle cx="12" cy="12" r="4" />
    </Icon>
  ),
  triads: (
    <Icon>
      <path d="M12 3l9 16H3z" />
    </Icon>
  ),
  builder: (
    <Icon>
      <rect x="4" y="4" width="16" height="16" rx="2" />
      <path d="M4 10h16M10 4v16" />
    </Icon>
  ),
  chords: (
    <Icon>
      <circle cx="11" cy="11" r="7" />
      <path d="M21 21l-4.5-4.5" />
    </Icon>
  ),
  practice: (
    <Icon>
      <path d="M9 11l3 3 8-8" />
      <path d="M20 12v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h9" />
    </Icon>
  ),
  recognition: (
    <Icon>
      <path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z" />
      <circle cx="12" cy="12" r="3" />
    </Icon>
  ),
  intervals: (
    <Icon>
      <path d="M4 18V6M20 18V10M4 12h16" />
    </Icon>
  ),
  voices: (
    <Icon>
      <path d="M3 17c4 0 4-10 9-10s5 10 9 10" />
    </Icon>
  ),
  tuner: (
    <Icon>
      <path d="M3 17a9 9 0 0 1 18 0M12 17l4-7" />
    </Icon>
  ),
};
