import type { ButtonHTMLAttributes } from 'react';
import { keepFocus } from './keepFocus';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost';

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant };

const join = (...parts: (string | undefined)[]) => parts.filter(Boolean).join(' ');

/** An action button; one primary per screen, secondary for the rest, ghost for quiet actions. */
export function Button({ variant = 'secondary', className, onMouseDown, ...rest }: ButtonProps): React.JSX.Element {
  return <button type="button" {...rest} onMouseDown={keepFocus(onMouseDown)} className={join('btn', `btn-${variant}`, className)} />;
}

type PillProps = ButtonHTMLAttributes<HTMLButtonElement> & { pressed: boolean };

/** A text option toggle that reports its state through aria-pressed. */
export function Pill({ pressed, className, onMouseDown, ...rest }: PillProps): React.JSX.Element {
  return <button type="button" {...rest} onMouseDown={keepFocus(onMouseDown)} className={join('pill', className)} aria-pressed={pressed} />;
}
