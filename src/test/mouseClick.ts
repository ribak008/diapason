import { fireEvent } from '@testing-library/react';

/**
 * Plays a real mouse click: mouse down, the browser's default focus move (unless the
 * page prevented it), then click. `fireEvent.click` alone never moves focus in jsdom.
 */
export function mouseClick(element: HTMLElement | SVGElement): void {
  if (fireEvent.mouseDown(element)) element.focus();
  fireEvent.click(element);
}
