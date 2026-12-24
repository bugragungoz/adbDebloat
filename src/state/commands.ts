/** Every command and setting once, for the keys, the menu on the logo and the search (Ctrl+K). */
import { api } from '../api';
import { locale, t } from '../i18n';
import type { MenuEntry } from '../components/Menu';
import { review, undoLast } from './batch';
import { confirmQueue } from './dialogs';
import { loadPackages, loadingPackages, ready } from './device';
import { stepZoom } from './settings';
import { menu, overlay, page, settingsSection, type SettingsSection } from './ui';
import { lookForUpdate } from './updates';

export const OWNER_URL = 'https://github.com/bugragungoz';
export const REPO_URL = `${OWNER_URL}/adbDebloat`;
export const manualUrl = () => `${REPO_URL}/blob/master/docs/${locale.value === 'tr' ? 'MANUAL.tr.md' : 'MANUAL.md'}`;

export interface Command {
  id: string;
  /** As it is written on the key list. */
  keys?: string;
  run: () => void;
  off?: () => string | undefined;
}

const noPhone = () => (ready.value ? undefined : t('commands.needsPhone'));
const toggle = (which: 'commands' | 'keys') => (overlay.value = overlay.value === which ? null : which);

export const openSettings = (section: SettingsSection = 'appearance') => {
  overlay.value = null;
  settingsSection.value = section;
};

export const COMMANDS: Command[] = [
  { id: 'find', keys: 'Ctrl+K', run: () => toggle('commands') },
  { id: 'settings', keys: 'Ctrl+,', run: () => openSettings() },
  { id: 'phone', keys: 'Ctrl+1', run: () => (page.value = 'phone') },
  { id: 'apps', keys: 'Ctrl+2', run: () => (page.value = 'apps') },
  { id: 'history', keys: 'Ctrl+3', run: () => (page.value = 'history') },
  { id: 'read', keys: 'F5', run: () => void loadPackages(), off: () => noPhone() ?? (loadingPackages.value ? t('apps.reading') : undefined) },
  { id: 'undo', keys: 'Ctrl+Z', run: undoLast, off: noPhone },
  { id: 'fullscreen', keys: 'F11', run: () => void api.windowAction('toggleFullscreen') },
  { id: 'larger', keys: 'Ctrl++', run: () => stepZoom(1) },
  { id: 'smaller', keys: 'Ctrl+-', run: () => stepZoom(-1) },
  { id: 'usualSize', keys: 'Ctrl+0', run: () => stepZoom(0) },
  { id: 'keys', keys: 'F1', run: () => toggle('keys') },
  { id: 'manual', run: () => void api.openUrl(manualUrl()) },
  {
    id: 'update',
    run: () => {
      openSettings('about');
      void lookForUpdate();
    },
  },
  { id: 'quit', keys: 'Alt+F4', run: () => void api.windowAction('close') },
];

export const command = (id: string): Command => COMMANDS.find((c) => c.id === id)!;

/** The settings the search finds, with the section each one is in. */
export const SETTINGS: { id: string; section: SettingsSection }[] = [
  { id: 'theme', section: 'appearance' },
  { id: 'zoom', section: 'appearance' },
  { id: 'ownTitleBar', section: 'appearance' },
  { id: 'fillScreen', section: 'appearance' },
  { id: 'language', section: 'appearance' },
  { id: 'expert', section: 'safety' },
  { id: 'community', section: 'list' },
  { id: 'adbPath', section: 'adb' },
  { id: 'checkUpdates', section: 'about' },
];

const entry = (id: string): MenuEntry => {
  const c = command(id);
  return { label: t(`commands.${id}`), run: c.run, off: c.off?.(), ...(c.keys ? { keys: c.keys } : {}) };
};

/** The menu on the logo: the phone's work, help, the program. */
export const appMenu = (): MenuEntry[] => [entry('undo'), 'line', entry('find'), entry('keys'), entry('manual'), 'line', entry('fullscreen'), entry('settings'), entry('quit')];

const inField = (e: KeyboardEvent) => e.target instanceof HTMLElement && e.target.matches('input, textarea, [contenteditable]');

/** The command a key press means. Letters are read by their place too, for other keyboard layouts. */
export function commandFor(e: Pick<KeyboardEvent, 'key' | 'ctrlKey' | 'altKey' | 'metaKey' | 'shiftKey'>): string | null {
  if (e.altKey || e.metaKey) return null;
  if (!e.ctrlKey) return { F1: 'keys', F5: 'read', F11: 'fullscreen' }[e.key] ?? null;
  return (
    { k: 'find', ',': 'settings', '1': 'phone', '2': 'apps', '3': 'history', z: 'undo', r: 'read', '+': 'larger', '=': 'larger', '-': 'smaller', '0': 'usualSize' }[
      e.key.toLowerCase()
    ] ?? null
  );
}

/** Works while a window is open over the page too; the others wait until it is closed. */
const ALWAYS = new Set(['find', 'keys', 'settings', 'fullscreen', 'larger', 'smaller', 'usualSize']);

export function onKey(e: KeyboardEvent): void {
  const id = commandFor(e);
  if (!id || (id === 'undo' && inField(e))) return;
  // F5 and Ctrl+R would load the page again, F11 and Ctrl with plus are the browser's own.
  e.preventDefault();
  if (menu.value || confirmQueue.value.length) return;
  // The review is a decision to make: nothing opens over it.
  if (review.value && !['fullscreen', 'larger', 'smaller', 'usualSize'].includes(id)) return;
  if ((settingsSection.value || overlay.value) && !ALWAYS.has(id)) return;
  const c = command(id);
  if (!c.off?.()) c.run();
}
