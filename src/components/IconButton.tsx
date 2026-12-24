import type { JSX } from 'preact';
import { Icon } from './Icon';

export interface IconButtonProps extends Omit<JSX.ButtonHTMLAttributes<HTMLButtonElement>, 'icon' | 'label' | 'type'> {
  /** The name and, when there is one, the key: "Settings (Ctrl+,)". Also the tooltip. */
  label: string;
  icon: string;
  disabled?: boolean;
}

export function IconButton({ label, icon, class: cls, ...rest }: IconButtonProps) {
  return (
    <button type="button" class={['bg-iconbtn', cls].filter(Boolean).join(' ')} aria-label={label} title={label} {...rest}>
      <Icon name={icon} />
    </button>
  );
}
