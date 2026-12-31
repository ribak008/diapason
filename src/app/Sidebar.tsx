import { FretCountControl, LabelModeControl } from '../ui/Controls';
import type { DisplayMode } from '../ui/highlights';
import type { Tab } from './App';
import { NAV_ICONS } from './navIcons';

export const NAV_GROUPS: readonly {
  label: 'Explorar' | 'Practicar' | 'Herramientas';
  items: readonly { tab: Tab; name: string }[];
}[] = [
  {
    label: 'Explorar',
    items: [
      { tab: 'notes', name: 'Notas y escalas' },
      { tab: 'key', name: 'Tonalidad' },
      { tab: 'triads', name: 'Tríadas' },
      { tab: 'builder', name: 'Constructor de acordes' },
      { tab: 'chords', name: 'Detector de acordes' },
    ],
  },
  {
    label: 'Practicar',
    items: [
      { tab: 'practice', name: 'Marcar tríadas' },
      { tab: 'recognition', name: 'Reconocer tríadas' },
      { tab: 'intervals', name: 'Intervalos' },
      { tab: 'voices', name: 'Conducción de voces' },
    ],
  },
  {
    label: 'Herramientas',
    items: [{ tab: 'tuner', name: 'Afinador' }],
  },
];

/** Whether the tab draws note labels, so the "Etiquetas" setting applies to it. */
export function usesLabels(tab: Tab): boolean {
  return tab !== 'chords' && tab !== 'intervals' && tab !== 'tuner';
}

/** Whether the tab draws a fretboard, so the "Trastes" setting applies to it. */
export function usesFrets(tab: Tab): boolean {
  return tab !== 'intervals' && tab !== 'tuner';
}

export interface SidebarProps {
  tab: Tab;
  onTabChange: (tab: Tab) => void;
  labelMode: DisplayMode;
  onLabelModeChange: (mode: DisplayMode) => void;
  fretCount: 12 | 24;
  onFretCountChange: (fretCount: 12 | 24) => void;
}

export function Sidebar({
  tab,
  onTabChange,
  labelMode,
  onLabelModeChange,
  fretCount,
  onFretCountChange,
}: SidebarProps): React.JSX.Element {
  const showLabels = usesLabels(tab);
  const showFrets = usesFrets(tab);

  return (
    <nav className="sidebar" aria-label="Navegación">
      <div className="brand">
        <span className="brand-mark" aria-hidden="true">
          D
        </span>
        <h1 className="brand-name">Diappason</h1>
      </div>
      <div role="tablist" aria-orientation="vertical" aria-label="Secciones" className="nav-list">
        {NAV_GROUPS.map((group) => (
          <div key={group.label} role="none" className="nav-group">
            <div className="group-label" aria-hidden="true">
              {group.label}
            </div>
            {group.items.map((item) => (
              <button
                key={item.tab}
                type="button"
                role="tab"
                className="nav-item"
                aria-selected={tab === item.tab}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => onTabChange(item.tab)}
              >
                {NAV_ICONS[item.tab]}
                <span className="nav-name">{item.name}</span>
              </button>
            ))}
          </div>
        ))}
      </div>
      {(showLabels || showFrets) && (
        <div className="sidebar-foot">
          {showLabels && <LabelModeControl mode={labelMode} onModeChange={onLabelModeChange} />}
          {showFrets && <FretCountControl fretCount={fretCount} onFretCountChange={onFretCountChange} />}
        </div>
      )}
    </nav>
  );
}
