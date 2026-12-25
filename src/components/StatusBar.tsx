/** The quiet news: what is going on, how far, and which version this is. */
import { api } from '../api';
import { formatNumber, t } from '../i18n';
import { run } from '../state/batch';
import { REPO_URL, openSettings } from '../state/commands';
import { current, device, status, statusError } from '../state/device';
import { page } from '../state/ui';
import { newVersion } from '../state/updates';

function Now() {
  const s = status.value;
  const d = current.value;
  const problem = statusError.value ?? (s && !s.adb ? t('status.noAdb') : null);
  if (problem) {
    return (
      <button type="button" class="is-error" onClick={() => (page.value = 'phone')}>
        {problem}
      </button>
    );
  }
  if (!s) return <span>{t('status.starting')}</span>;
  return (
    <b>
      <span class={`dot ${d ? (d.state === 'ready' ? 'is-ok' : 'is-caution') : ''}`} />
      {d ? `${device.value?.name ?? d.serial}, ${t(`phone.state.${d.state}`)}` : t('status.noPhone')}
    </b>
  );
}

export function StatusBar() {
  const s = status.value;
  const r = run.value;
  const next = newVersion();
  return (
    <footer class="statusbar">
      <Now />
      {r && !r.session && !r.error ? <span>{t('review.progress', { done: r.results.length, total: r.total })}</span> : null}
      {s?.adb ? <span class="mono">{t('status.adb', { version: s.adb.version })}</span> : null}
      {s ? <span class="truncate">{t(s.knowledge.source === 'community' ? 'status.listCommunity' : 'status.listBuiltin', { count: formatNumber(s.knowledge.packages) })}</span> : null}
      {api.simulated ? <span title={t('status.demoHint')}>{t('status.demo')}</span> : null}
      <span class="grow" />
      <button type="button" class={`mono ${next ? 'is-new' : ''}`} title={t('status.toAbout')} onClick={() => openSettings('about')}>
        {next ? t('status.newVersion', { version: __APP_VERSION__, next }) : `v${__APP_VERSION__}`}
      </button>
      <button type="button" title={REPO_URL} onClick={() => void api.openUrl(REPO_URL)}>
        GitHub
      </button>
    </footer>
  );
}
