import { useEffect } from 'preact/hooks';
import { t } from './i18n';
import { onKey } from './state/commands';
import { startPolling } from './state/device';
import { loadHistory } from './state/history';
import { settings } from './state/settings';
import { overlay, page, settingsSection } from './state/ui';
import { startUpdates } from './state/updates';
import { watchWindow } from './state/window';
import { CommandSearch } from './components/CommandSearch';
import { ConfirmHost } from './components/ConfirmHost';
import { KeysDialog } from './components/Keys';
import { MenuHost } from './components/Menu';
import { Notice } from './components/Notice';
import { StatusBar } from './components/StatusBar';
import { TitleBar } from './components/TitleBar';
import { Apps } from './pages/Apps';
import { History } from './pages/History';
import { Phone } from './pages/Phone';
import { ReviewDialog } from './pages/Review';
import { SettingsWindow } from './pages/Settings';

/** The web page's own menu (Back, Reload) says nothing here; fields keep theirs for paste. */
function noPageMenu(e: MouseEvent) {
  if (!(e.target instanceof HTMLElement && e.target.matches('input, textarea'))) e.preventDefault();
}

export function App() {
  useEffect(() => {
    void loadHistory();
    startPolling();
    void watchWindow();
    void startUpdates();
    document.addEventListener('keydown', onKey);
    document.addEventListener('contextmenu', noPageMenu);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('contextmenu', noPageMenu);
    };
  }, []);

  return (
    <div class={`app ${settings.value?.ownTitleBar === false ? '' : 'own-bar'}`}>
      <a class="skip-link" href="#main">
        {t('nav.toPage')}
      </a>
      <TitleBar />
      <main id="main" class="main" tabIndex={-1}>
        {page.value === 'phone' ? <Phone /> : null}
        {page.value === 'apps' ? <Apps /> : null}
        {page.value === 'history' ? <History /> : null}
      </main>
      <StatusBar />
      {settingsSection.value ? <SettingsWindow /> : null}
      {overlay.value === 'commands' ? <CommandSearch /> : null}
      {overlay.value === 'keys' ? <KeysDialog /> : null}
      <ReviewDialog />
      <ConfirmHost />
      <MenuHost />
      <Notice />
    </div>
  );
}
