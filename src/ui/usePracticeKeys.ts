import { useEffect, useRef } from 'react';

const TYPING_TARGETS = 'input, textarea, select, [contenteditable]';
const ACTIVATABLE_TARGETS = 'button, [role="radio"], [role="tab"], [role="checkbox"]';

/**
 * Binds single-key shortcuts on `document` while mounted. Keys are `event.key`
 * lowercased (`'enter'`, `'arrowright'`, `' '`, `'1'`, `'q'`). Always runs the
 * latest bindings, so callers may pass a new object on every render.
 */
export function usePracticeKeys(bindings: Readonly<Record<string, () => void>>): void {
  const latest = useRef(bindings);
  latest.current = bindings;

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent): void {
      if (event.defaultPrevented || event.repeat) return;
      if (event.ctrlKey || event.altKey || event.metaKey) return;

      const target = event.target instanceof Element ? event.target : null;
      if (target?.closest(TYPING_TARGETS)) return;

      const key = event.key.toLowerCase();
      if ((key === 'enter' || key === ' ') && target?.closest(ACTIVATABLE_TARGETS)) return;

      const action = Object.hasOwn(latest.current, key) ? latest.current[key] : undefined;
      if (!action) return;
      event.preventDefault();
      action();
    }

    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, []);
}
