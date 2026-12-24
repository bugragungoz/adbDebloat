/**
 * A newer version of adbDebloat, always in exactly one state. The start only asks; downloading and
 * installing wait for a click.
 */
import { signal } from '@preact/signals';
import { api } from '../api';
import { toAppError } from '../api/invoke';
import type { UpdateInfo, UpdateProgress } from '../api/types';
import { t } from '../i18n';
import { errorMessage } from '../lib/errors';
import { settings } from './settings';
import { toast } from './toasts';

export type Update =
  | { state: 'notAsked' }
  | { state: 'asking' }
  | { state: 'newest'; at: number }
  | { state: 'available'; info: UpdateInfo }
  | { state: 'downloading'; info: UpdateInfo; progress: UpdateProgress }
  | { state: 'ready'; info: UpdateInfo }
  | { state: 'installing'; info: UpdateInfo }
  /** `info` when the download failed, so trying again downloads instead of asking. */
  | { state: 'failed'; message: string; info?: UpdateInfo };

export const update = signal<Update>({ state: 'notAsked' });

/** The version that waits, for the status bar. */
export const newVersion = (): string | null => ('info' in update.value ? (update.value.info?.version ?? null) : null);

/** `quiet` is the question at the start: without a connection it says nothing. */
export async function lookForUpdate(quiet = false): Promise<void> {
  if (['asking', 'downloading', 'installing'].includes(update.value.state)) return;
  update.value = { state: 'asking' };
  try {
    const info = await api.checkUpdate();
    update.value = info ? { state: 'available', info } : { state: 'newest', at: Date.now() };
  } catch (e) {
    update.value = quiet ? { state: 'notAsked' } : { state: 'failed', message: errorMessage(e) };
  }
}

export async function downloadUpdate(info: UpdateInfo): Promise<void> {
  update.value = { state: 'downloading', info, progress: { done: 0, total: info.size ?? 0 } };
  const off = await api.onUpdateProgress((progress) => {
    if (update.value.state === 'downloading') update.value = { ...update.value, progress };
  });
  try {
    await api.downloadUpdate();
    update.value = { state: 'ready', info };
  } catch (e) {
    update.value = toAppError(e).code === 'update_cancelled' ? { state: 'available', info } : { state: 'failed', message: errorMessage(e), info };
  } finally {
    off();
  }
}

export async function installUpdate(info: UpdateInfo): Promise<void> {
  update.value = { state: 'installing', info };
  try {
    await api.installUpdate();
  } catch (e) {
    update.value = { state: 'ready', info };
    toast(errorMessage(e), { tone: 'warn' });
  }
}

/** At the start: say how an update went, then ask for a newer version when that is allowed. */
export async function startUpdates(): Promise<void> {
  const launched = await api.launched();
  if (launched === 'updated') toast(t('update.updated', { version: __APP_VERSION__ }), { tone: 'ok' });
  if (launched === 'updateFailed') toast(t('update.notInstalled', { version: __APP_VERSION__ }), { tone: 'warn' });
  if (settings.value?.checkUpdates) await lookForUpdate(true);
}
