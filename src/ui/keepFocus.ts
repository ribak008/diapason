import type { MouseEvent } from 'react';

/** Keeps a mouse click from moving focus to the control, so Enter and Space keep driving the screen shortcuts. Tab focus is unaffected. */
export function keepFocus<E extends HTMLElement>(
  onMouseDown?: (event: MouseEvent<E>) => void,
): (event: MouseEvent<E>) => void {
  return (event) => {
    event.preventDefault();
    onMouseDown?.(event);
  };
}
