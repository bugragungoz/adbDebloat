import type { ComponentChildren, JSX } from 'preact';
import { Icon } from './Icon';

type Variant = 'outline' | 'primary' | 'quiet' | 'danger';

export interface ButtonProps extends Omit<JSX.ButtonHTMLAttributes<HTMLButtonElement>, 'icon' | 'size' | 'type'> {
  variant?: Variant;
  icon?: string;
  type?: 'button' | 'submit' | 'reset';
  disabled?: boolean;
  children?: ComponentChildren;
}

/** A pill; one filled (`primary`) on a screen. `quiet` and `danger` are additions (added). */
export function Button({ variant = 'outline', icon, type = 'button', class: cls, children, ...rest }: ButtonProps) {
  const classes = ['bg-btn', variant !== 'outline' && `bg-btn-${variant}`, cls].filter(Boolean).join(' ');
  return (
    <button type={type} class={classes} {...rest}>
      {icon ? <Icon name={icon} /> : null}
      {children}
    </button>
  );
}
