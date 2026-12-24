/** The one menu that can be open: the logo's, or the right-click menu of an app. */
import { useLayoutEffect, useRef, useState } from 'preact/hooks';
import { menu } from '../state/ui';
import { arrowKeys } from './Misc';

export type MenuEntry =
  | {
      label: string;
      /** The key, on the right. */
      keys?: string;
      run: () => void;
      /** Why it cannot be used now: it is dimmed and says this. */
      off?: string | undefined;
    }
  | 'line';

export function MenuHost() {
  const m = menu.value;
  return m ? <OpenMenu key={`${m.x},${m.y}`} {...m} /> : null;
}

function OpenMenu({ items, x, y, label }: NonNullable<typeof menu.value>) {
  const ref = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState({ left: x, top: y });
  useLayoutEffect(() => {
    const box = ref.current!;
    const opener = document.activeElement as HTMLElement | null;
    // Inside the window, whatever corner was clicked.
    setAt({ left: Math.max(8, Math.min(x, document.body.clientWidth - box.offsetWidth - 8)), top: Math.max(8, Math.min(y, document.body.clientHeight - box.offsetHeight - 8)) });
    box.querySelector<HTMLElement>('button')?.focus();
    const close = () => (menu.value = null);
    const outside = (e: Event) => {
      if (!box.contains(e.target as Node)) close();
    };
    const key = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' && e.key !== 'Tab') return;
      e.preventDefault();
      e.stopPropagation();
      close();
    };
    document.addEventListener('mousedown', outside, true);
    document.addEventListener('keydown', key, true);
    window.addEventListener('blur', close);
    window.addEventListener('resize', close);
    return () => {
      document.removeEventListener('mousedown', outside, true);
      document.removeEventListener('keydown', key, true);
      window.removeEventListener('blur', close);
      window.removeEventListener('resize', close);
      opener?.focus?.();
    };
  }, []);
  return (
    <div ref={ref} class="menu" role="menu" aria-label={label} style={at} onKeyDown={arrowKeys} onContextMenu={(e) => e.preventDefault()}>
      {items.map((item, i) =>
        item === 'line' ? (
          <hr key={i} />
        ) : (
          <button
            key={i}
            type="button"
            role="menuitem"
            class="menu-item"
            aria-disabled={item.off ? 'true' : undefined}
            title={item.off}
            onClick={() => {
              if (item.off) return;
              menu.value = null;
              item.run();
            }}
          >
            <span>{item.label}</span>
            {item.keys ? <kbd>{item.keys}</kbd> : null}
          </button>
        ),
      )}
    </div>
  );
}
