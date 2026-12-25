/**
 * The title bar is the toolbar. Six zones, always in this order: who (logo, name, phone), what to do,
 * pages, how it stands, tools, the window. Empty places move the window; Tauri does that for
 * `data-tauri-drag-region`, and a double click fills the screen or goes back.
 */
import { api } from '../api';
import { formatNumber, t } from '../i18n';
import { appMenu, command, openSettings } from '../state/commands';
import { review } from '../state/batch';
import { confirmQueue } from '../state/dialogs';
import { current, device, devices, packages, status, statusError } from '../state/device';
import { sessions } from '../state/history';
import { settings } from '../state/settings';
import { menu, overlay, page, settingsSection, type Page } from '../state/ui';
import { windowState } from '../state/window';
import { Icon, Mark } from './Icon';
import { IconButton } from './IconButton';

const PAGES: { page: Page; icon: string; count: () => number }[] = [
  { page: 'phone', icon: 'phone', count: () => (devices.value.length > 1 ? devices.value.length : 0) },
  { page: 'apps', icon: 'apps', count: () => packages.value?.length ?? 0 },
  { page: 'history', icon: 'history', count: () => sessions.value.length },
];

function phoneName(): string {
  const d = current.value;
  return d ? device.value?.name || d.model?.replace(/_/g, ' ') || d.serial : '';
}

/** One word on how the phone stands, with the color of its dot. */
function stand(): { tone: string; text: string } {
  const d = current.value;
  if (statusError.value) return { tone: 'is-warn', text: t('status.error') };
  if (!status.value) return { tone: '', text: t('status.starting') };
  if (!status.value.adb) return { tone: 'is-warn', text: t('status.noAdb') };
  if (!d) return { tone: '', text: t('status.noPhone') };
  return { tone: d.state === 'ready' ? 'is-ok' : 'is-caution', text: t(`phone.state.${d.state}`) };
}

function WindowButtons() {
  const { maximized, fullscreen } = windowState.value;
  const large = maximized || fullscreen;
  const names = { minimize: t('window.minimize'), size: t(large ? 'window.restore' : 'window.maximize'), close: t('common.close') };
  return (
    <div class="bar-window">
      <button type="button" aria-label={names.minimize} title={names.minimize} onClick={() => void api.windowAction('minimize')}>
        <Icon name="minimize" />
      </button>
      <button type="button" aria-label={names.size} title={names.size} onClick={() => void api.windowAction('toggleMaximize')}>
        <Icon name={large ? 'unmaximize' : 'maximize'} />
      </button>
      <button type="button" class="is-close" aria-label={names.close} title={names.close} onClick={() => void api.windowAction('close')}>
        <Icon name="close" />
      </button>
    </div>
  );
}

export function TitleBar() {
  const own = settings.value?.ownTitleBar ?? true;
  const { fullscreen, focused } = windowState.value;
  const s = stand();
  const read = command('read');
  const off = read.off?.();
  // While a window is open over the page, the bar still moves and closes the program, no more.
  const inert = !!(settingsSection.value || overlay.value || review.value || confirmQueue.value.length);
  return (
    <header class={`titlebar ${own ? 'has-buttons' : ''} ${focused ? '' : 'is-away'}`} data-tauri-drag-region={own && !fullscreen ? 'deep' : 'false'}>
      <button
        type="button"
        class="bar-app"
        aria-haspopup="menu"
        inert={inert}
        onClick={(e) => {
          const at = e.currentTarget.getBoundingClientRect();
          menu.value = { items: appMenu(), x: at.left, y: at.bottom + 6, label: 'adbDebloat' };
        }}
      >
        <Mark size={20} />
        adbDebloat
        {current.value ? <span class="bar-model truncate">{phoneName()}</span> : null}
        <Icon name="chevronDown" size={14} class="chevron" />
      </button>
      <span class="bar-sep" />
      <button type="button" class="bg-btn bar-action" inert={inert} disabled={!!off} aria-label={t('commands.read')} title={off ?? `${t('commands.read')} (F5)`} onClick={read.run}>
        <Icon name="refresh" />
        <span class="label">{t('commands.read')}</span>
      </button>
      <span class="bar-sep" />
      <nav class="seg" aria-label={t('nav.label')} inert={inert}>
        {PAGES.map((p, i) => {
          const count = p.count();
          return (
            <button key={p.page} type="button" aria-label={t(`nav.${p.page}`)} title={`${t(`nav.${p.page}`)} (Ctrl+${i + 1})`} aria-current={page.value === p.page ? 'page' : undefined} onClick={() => (page.value = p.page)}>
              <Icon name={p.icon} />
              <span class="label">{t(`nav.${p.page}`)}</span>
              {count ? <span class="count">{formatNumber(count)}</span> : null}
            </button>
          );
        })}
      </nav>
      <span class="bar-gap" />
      <span class="bar-state" title={s.text}>
        <span class={`dot ${s.tone}`} />
        <span class="label">{s.text}</span>
      </span>
      <span class="bar-sep" />
      <span inert={inert}>
        <IconButton label={`${t('commands.settings')} (Ctrl+,)`} icon="settings" onClick={() => openSettings()} />
      </span>
      {own ? <WindowButtons /> : null}
    </header>
  );
}
