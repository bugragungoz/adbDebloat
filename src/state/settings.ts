/** Settings (kept by the Rust side) and the theme and language they select. */
import { computed, effect, signal } from '@preact/signals';
import { api } from '../api';
import { ZOOMS, type Settings } from '../api/types';
import { setLanguage } from '../i18n';
import { errorMessage } from '../lib/errors';
import { resolveTheme } from '../lib/themes';
import { toast } from './toasts';

export const settings = signal<Settings | null>(null);

const light = typeof matchMedia === 'function' ? matchMedia('(prefers-color-scheme: light)') : null;
const systemDark = signal(!light?.matches);
light?.addEventListener?.('change', (e) => (systemDark.value = !e.matches));

export const theme = computed(() => resolveTheme(settings.value?.theme ?? 'system', systemDark.value));

effect(() => {
  if (typeof document !== 'undefined') document.documentElement.dataset.theme = theme.value;
});

effect(() => {
  setLanguage(settings.value?.language ?? 'system');
});

export async function loadSettings(): Promise<void> {
  settings.value = await api.getSettings();
}

/** Saves a change; the screen updates at once and settles on what the Rust side stored. */
export async function saveSettings(patch: Partial<Settings>): Promise<boolean> {
  const before = settings.value;
  if (!before) return false;
  settings.value = { ...before, ...patch };
  try {
    settings.value = await api.setSettings({ ...before, ...patch });
    return true;
  } catch (e) {
    settings.value = before;
    toast(errorMessage(e), { tone: 'warn' });
    return false;
  }
}

/** One step larger (1), smaller (-1) or back to 100 % (0). */
export function stepZoom(step: -1 | 0 | 1): void {
  const s = settings.value;
  if (!s) return;
  const at = ZOOMS.indexOf(s.zoom);
  const next = step === 0 ? 100 : ZOOMS[at + step];
  if (next && next !== s.zoom) void saveSettings({ zoom: next });
}
