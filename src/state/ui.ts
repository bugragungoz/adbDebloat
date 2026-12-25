/** Where the window is: the page, what is open over it, the Apps filters and selection. */
import { signal } from '@preact/signals';
import type { Removal } from '../api/types';
import type { MenuEntry } from '../components/Menu';

export type Page = 'phone' | 'apps' | 'history';
export type SettingsSection = 'appearance' | 'safety' | 'list' | 'adb' | 'about';
export type StateFilter = 'installed' | 'off' | 'all';
export type Level = Removal | 'unknown';

export const page = signal<Page>('phone');

/** The section of the Settings window, or null while it is closed. */
export const settingsSection = signal<SettingsSection | null>(null);
/** The small windows over the page: find a command, all keys. */
export const overlay = signal<'commands' | 'keys' | null>(null);
/** The menu that is open, at its corner on the screen. */
export const menu = signal<{ items: MenuEntry[]; x: number; y: number; label: string } | null>(null);

export const search = signal('');
export const stateFilter = signal<StateFilter>('installed');
export const levels = signal<Set<Level>>(new Set(['recommended', 'advanced', 'expert', 'unsafe', 'unknown']));
export const systemOnly = signal(false);

export const selection = signal<Set<string>>(new Set());
export const openPackage = signal<string | null>(null);

export function toggleLevel(level: Level): void {
  const next = new Set(levels.value);
  if (next.has(level)) next.delete(level);
  else next.add(level);
  levels.value = next;
}

export function setSelected(names: string[], on: boolean): void {
  const next = new Set(selection.value);
  for (const n of names) {
    if (on) next.add(n);
    else next.delete(n);
  }
  selection.value = next;
}

export function clearSelection(): void {
  selection.value = new Set();
}
