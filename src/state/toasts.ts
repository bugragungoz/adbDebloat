/**
 * The notice at the bottom: what happened, with an optional action (Undo). One at a time; a new one
 * takes the place of the old. It leaves after five seconds, not while the mouse is over it; an error
 * stays until closed.
 */
import { signal } from '@preact/signals';

export type ToastTone = 'info' | 'ok' | 'warn';

export interface Toast {
  id: number;
  message: string;
  tone: ToastTone;
  actionLabel?: string | undefined;
  onAction?: (() => void) | undefined;
}

const STAYS_MS = 5000;

export const currentToast = signal<Toast | null>(null);
let next = 1;
let timer: ReturnType<typeof setTimeout> | undefined;

export function dismissToast(): void {
  clearTimeout(timer);
  currentToast.value = null;
}

/** Stops the clock while the mouse or the focus is on the notice, and starts it again after. */
export function holdToast(hold: boolean): void {
  clearTimeout(timer);
  if (!hold && currentToast.value && currentToast.value.tone !== 'warn') timer = setTimeout(dismissToast, STAYS_MS);
}

export function toast(message: string, opts: Partial<Omit<Toast, 'id' | 'message'>> = {}): void {
  currentToast.value = { id: next++, message, tone: 'info', ...opts };
  holdToast(false);
}
