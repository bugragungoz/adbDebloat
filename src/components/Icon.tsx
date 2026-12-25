import type { JSX } from 'preact';
import { UI_ICONS } from './icons';

interface Props {
  name: string;
  size?: number;
  class?: string;
  title?: string;
}

const line = {
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  'stroke-width': '1.6',
  'stroke-linecap': 'round',
  'stroke-linejoin': 'round',
} as const;

/** A UI icon. Decorative unless `title` is given. A path written `fill:...` is drawn filled. */
export function Icon({ name, size = 17, class: cls, title }: Props): JSX.Element {
  const paths = UI_ICONS[name] ?? UI_ICONS.info!;
  return (
    <svg class={cls ? `icon ${cls}` : 'icon'} width={size} height={size} {...line} aria-hidden={title ? undefined : 'true'} role={title ? 'img' : undefined}>
      {title ? <title>{title}</title> : null}
      {paths.map((d) =>
        d.startsWith('fill:') ? <path d={d.slice(5)} key={d} fill="currentColor" stroke="none" /> : <path d={d} key={d} />,
      )}
    </svg>
  );
}

/** The logo: a phone with a minus (docs/design/icon.svg). */
export function Mark({ size }: { size: number }) {
  return (
    <svg class="mark" width={size} height={size} {...line} aria-hidden="true">
      <path d="M13.5 21.5H7A2.5 2.5 0 0 1 4.5 19V5A2.5 2.5 0 0 1 7 2.5h7A2.5 2.5 0 0 1 16.5 5v6" />
      <path d="M8.5 18.5h2" />
      <circle cx="18" cy="17.5" r="4" />
      <path d="M16 17.5h4" />
    </svg>
  );
}
