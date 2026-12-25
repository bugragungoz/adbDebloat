/** The update in About: always in one state, with one step forward. */
import { api } from '../api';
import type { News } from '../api/types';
import { t } from '../i18n';
import { formatBytes, formatTime } from '../lib/format';
import { REPO_URL } from '../state/commands';
import { status } from '../state/device';
import { downloadUpdate, installUpdate, lookForUpdate, update } from '../state/updates';
import { Button } from './Button';
import { Meter } from './Misc';

const Page = ({ url, all }: { url: string; all?: boolean }) => (
  <Button icon="external" title={url} onClick={() => void api.openUrl(url)}>
    {t(all ? 'update.allVersions' : 'update.itsPage')}
  </Button>
);

function WhatIsNew({ news }: { news: News[] }) {
  if (!news.length) return null;
  return (
    <div class="news" tabIndex={0} role="region" aria-label={t('update.news')} lang="en">
      {news.map((n) =>
        n.groups.map((g) => (
          <div key={`${n.version} ${g.title}`}>
            <b>{news.length > 1 ? `${n.version} ${g.title}` : g.title}</b>
            <ul>
              {g.items.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
        )),
      )}
    </div>
  );
}

export function UpdatePanel() {
  const u = update.value;
  if (u.state === 'available') {
    const { info } = u;
    return (
      <div class="update">
        <p class="update-text">{t('update.available', { version: info.version, date: info.date })}</p>
        <WhatIsNew news={info.news} />
        {info.size === null ? <p class="note update-text">{t('update.byHand')}</p> : null}
        <div class="actions">
          {info.size === null ? null : (
            <Button variant="primary" icon="download" onClick={() => void downloadUpdate(info)}>
              {t('update.download')}
            </Button>
          )}
          <Page url={info.page} />
        </div>
      </div>
    );
  }
  if (u.state === 'downloading') {
    const { done, total } = u.progress;
    return (
      <div class="update">
        <p class="update-text num">{t('update.downloading', { version: u.info.version, done: formatBytes(done), total: formatBytes(total) })}</p>
        <Meter value={total ? done / total : 0} label={t('update.download')} />
        <Button onClick={() => void api.cancelUpdate()}>{t('common.cancel')}</Button>
      </div>
    );
  }
  if (u.state === 'ready' || u.state === 'installing') {
    const { info } = u;
    const waits = !!(status.value?.busy || status.value?.downloading);
    return (
      <div class="update">
        <p class="update-text">{t('update.ready', { version: info.version })}</p>
        <p class="note">{t(waits ? 'update.waits' : info.copy === 'installed' ? 'update.nextInstalled' : 'update.nextPortable')}</p>
        <div class="actions">
          <Button variant="primary" icon="refresh" disabled={waits || u.state === 'installing'} title={waits ? t('update.waits') : undefined} onClick={() => void installUpdate(info)}>
            {t('update.install')}
          </Button>
          <Page url={info.page} />
        </div>
      </div>
    );
  }
  if (u.state === 'failed') {
    const { info } = u;
    return (
      <div class="update">
        <p class="update-text tone-warn" role="alert">
          {u.message}
        </p>
        <div class="actions">
          <Button icon="refresh" onClick={() => void (info ? downloadUpdate(info) : lookForUpdate())}>
            {t('update.again')}
          </Button>
          <Page url={`${REPO_URL}/releases`} all />
        </div>
      </div>
    );
  }
  return (
    <div class="update">
      <div class="actions">
        <Button icon="refresh" disabled={u.state === 'asking'} onClick={() => void lookForUpdate()}>
          {t('commands.update')}
        </Button>
        <span class="note" role="status">
          {u.state === 'asking' ? t('update.asking') : u.state === 'newest' ? t('update.newest', { time: formatTime(u.at) }) : ''}
        </span>
      </div>
    </div>
  );
}
