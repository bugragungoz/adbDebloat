/** The window as the title bar shows it. Rust moves it; `toggleFullscreen` there is the one way in and out. */
import { signal } from '@preact/signals';
import { api } from '../api';
import type { WindowState } from '../api/types';
import { t } from '../i18n';
import { confirm } from './dialogs';

export const windowState = signal<WindowState>({ maximized: true, fullscreen: false, focused: true });

export async function watchWindow(): Promise<void> {
  await api.onWindowState((s) => (windowState.value = s));
  windowState.value = await api.windowState();
  let asking = false;
  await api.onCloseAsked(async () => {
    if (asking) return;
    asking = true;
    const ok = await confirm({
      title: t('window.closeTitle'),
      body: t('window.closeBody'),
      confirmLabel: t('window.closeAnyway'),
      cancelLabel: t('window.keepOpen'),
      danger: true,
    });
    asking = false;
    if (ok) void api.windowAction('quit');
  });
}
