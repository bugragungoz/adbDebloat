/**
 * A batch from review to result. Nothing is removed or disabled before the owner has seen the list
 * in the review dialog and pressed Start; the Rust side checks the safety rules again. Restoring
 * takes nothing away, so it starts at once.
 */
import { effect, signal } from '@preact/signals';
import { api } from '../api';
import type { Action, ItemResult, Session } from '../api/types';
import { t } from '../i18n';
import { errorMessage } from '../lib/errors';
import { device, loadPackages, packages as rows, ready } from './device';
import { loadHistory, sessions } from './history';
import { toast } from './toasts';
import { clearSelection } from './ui';

export interface Review {
  action: Action;
  packages: string[];
  /** The phone the list was made for; the batch runs on this one or not at all. */
  serial: string | null;
}

export interface Run {
  action: Action;
  total: number;
  results: ItemResult[];
  session: Session | null;
  error: string | null;
}

export const review = signal<Review | null>(null);
export const run = signal<Run | null>(null);

/** Opens the review of a batch; a restore skips it. */
export function openReview(action: Action, packages: string[]): void {
  run.value = null;
  review.value = { action, packages, serial: ready.peek()?.serial ?? null };
  if (action === 'restore') void startBatch(packages);
}

/** Whether a batch took something away that this phone can get back. */
export function canUndo(session: Session): boolean {
  const here = ready.value;
  return (
    session.action !== 'restore' &&
    session.items.some((i) => i.ok) &&
    !!here &&
    (here.serial === session.device.serial || device.value?.codename === session.device.codename)
  );
}

/** Restores what a batch removed or disabled and is still away. */
export function undo(session: Session): void {
  if (!canUndo(session) || review.peek()) return;
  const away = (name: string) => rows.peek()?.find((r) => r.name === name)?.state !== 'installed';
  const names = session.items.filter((i) => i.ok && away(i.package)).map((i) => i.package);
  if (names.length) openReview('restore', names);
  else toast(t('history.nothingToUndo'));
}

/** Undoes the newest batch, unless that was a restore. */
export function undoLast(): void {
  const last = sessions.peek()[0];
  if (last) undo(last);
}

// The phone under an open review went away or another took its place: the list no longer holds.
effect(() => {
  const serial = ready.value?.serial ?? null;
  const open = review.peek();
  if (!open || run.peek() || open.serial === serial) return;
  closeReview();
  toast(t('review.phoneChanged'), { tone: 'warn' });
});

export function closeReview(): void {
  const session = run.peek()?.session;
  review.value = null;
  run.value = null;
  const count = session?.items.filter((i) => i.ok).length ?? 0;
  if (session && session.action !== 'restore' && count) {
    toast(t(`history.batch.${session.action}`, { count }), { tone: 'ok', actionLabel: t('history.undo'), onAction: () => undo(session) });
  }
}

export async function startBatch(packages: string[]): Promise<void> {
  const r = review.value;
  const d = ready.value;
  if (!r || !d || d.serial !== r.serial || !packages.length) return;
  run.value = { action: r.action, total: packages.length, results: [], session: null, error: null };
  const off = await api.onBatchProgress((p) => {
    const current = run.value;
    if (current) run.value = { ...current, results: [...current.results, p.item] };
  });
  try {
    const session = await api.apply(d.serial, r.action, packages);
    run.value = { ...run.value!, results: session.items, session };
    clearSelection();
  } catch (e) {
    run.value = { ...run.value!, error: errorMessage(e) };
  } finally {
    off();
    void loadPackages();
    void loadHistory();
  }
}

export function stopBatch(): void {
  void api.stopBatch();
}
