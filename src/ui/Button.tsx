import type { ButtonHTMLAttributes } from 'react';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost';

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant };

const join = (...parts: (string | undefined)[]) => parts.filter(Boolean).join(' ');

/** An action button; one primary per screen, secondary for the rest, ghost for quiet actions. */
export function Button({ variant = 'secondary', className, ...rest }: ButtonProps): React.JSX.Element {
  return <button type="button" {...rest} className={join('btn', `btn-${variant}`, className)} />;
}

type PillProps = ButtonHTMLAttributes<HTMLButtonElement> & { pressed: boolean };

/** A text option toggle that reports its state through aria-pressed. */
export function Pill({ pressed, className, ...rest }: PillProps): React.JSX.Element {
  return <button type="button" {...rest} className={join('pill', className)} aria-pressed={pressed} />;
}
