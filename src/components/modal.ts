import type { RefObject } from 'preact';
import { useLayoutEffect, useRef } from 'preact/hooks';

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * What every window over the page does: focus moves in and stays in, Escape closes the topmost one,
 * and focus returns to what opened it. The element of `ref` sits directly in a `.bg-scrim`.
 */
export function useModal(ref: RefObject<HTMLElement>, onClose: () => void, busy = false, initialFocus?: string): void {
  const latest = useRef({ onClose, busy });
  latest.current = { onClose, busy };
  // Layout effect: focus moves in before the first paint, so a key pressed right away reaches the dialog.
  useLayoutEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    const box = ref.current!;
    const first = (initialFocus && box.querySelector<HTMLElement>(initialFocus)) || box.querySelector<HTMLElement>('.bg-dialog-body ' + FOCUSABLE) || box.querySelector<HTMLElement>(FOCUSABLE);
    first?.focus();
    const topmost = () => [...document.querySelectorAll('.bg-scrim')].at(-1) === box.parentElement;
    // Escape is heard on the document (wherever focus is) but only by the topmost dialog.
    const onDocKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || !topmost() || document.querySelector('.menu')) return;
      e.stopPropagation();
      e.preventDefault();
      if (!latest.current.busy) latest.current.onClose();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Tab' || !topmost() || document.querySelector('.menu')) return;
      const items = [...box.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((el) => el.offsetParent !== null || el === document.activeElement);
      const from = e.shiftKey ? items[0] : items.at(-1);
      // Focus can also be on nothing: WebKit gives a clicked button none.
      if (!items.length || (document.activeElement !== from && box.contains(document.activeElement))) return;
      e.preventDefault();
      (e.shiftKey ? items.at(-1) : items[0])!.focus();
    };
    // Whatever else took the focus out (WebKit on Linux does not call Shift+Tab a Tab).
    const onFocus = (e: FocusEvent) => {
      if (topmost() && !box.contains(e.target as Node)) box.querySelector<HTMLElement>(FOCUSABLE)?.focus();
    };
    document.addEventListener('focusin', onFocus);
    document.addEventListener('keydown', onDocKey, true);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('focusin', onFocus);
      document.removeEventListener('keydown', onDocKey, true);
      document.removeEventListener('keydown', onKey);
      opener?.focus?.();
    };
  }, []);
}
