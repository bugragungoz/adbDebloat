/** Every batch run so far, with what happened to each package and a way to undo it. */
import { useEffect, useState } from 'preact/hooks';
import type { Session } from '../api/types';
import { formatNumber, t } from '../i18n';
import { formatDateTime } from '../lib/format';
import { canUndo, undo } from '../state/batch';
import { loadHistory, sessions } from '../state/history';
import { page } from '../state/ui';
import { Button } from '../components/Button';
import { Icon } from '../components/Icon';
import { EmptyState, PageHeader } from '../components/Misc';
import { failureText } from './Review';

function Row({ session }: { session: Session }) {
  const [open, setOpen] = useState(false);
  const ok = session.items.filter((i) => i.ok).length;
  const failed = session.items.length - ok;
  const undoable = session.action !== 'restore' && ok > 0;
  return (
    <li class="history-row">
      <div class="history-head">
        <Icon name={session.action === 'restore' ? 'restore' : session.action === 'remove' ? 'trash' : 'ban'}  />
        <span class="history-title">{t(`history.batch.${session.action}`, { count: session.items.length })}</span>
        <span class="muted">
          {session.device.name} - {formatDateTime(session.at)}
        </span>
        <span class="grow" />
        <span class="badge badge-ok">{t('history.ok', { count: formatNumber(ok) })}</span>
        {failed ? <span class="badge badge-warn">{t('history.failed', { count: formatNumber(failed) })}</span> : null}
        <Button variant="quiet" icon={open ? 'chevronDown' : 'chevronRight'} onClick={() => setOpen(!open)} aria-expanded={open}>
          {open ? t('history.hide') : t('history.show')}
        </Button>
        {undoable ? (
          <Button
            icon="restore"
            disabled={!canUndo(session)}
            title={canUndo(session) ? undefined : t('history.otherPhone', { name: session.device.name })}
            onClick={() => undo(session)}
          >
            {t('history.undo')}
          </Button>
        ) : null}
      </div>
      {open ? (
        <ul class="history-items">
          {session.items.map((i) => (
            <li key={i.package}>
              <span class={`result-icon ${i.ok ? 'is-ok' : 'is-failed'}`}>
                <Icon name={i.ok ? 'checkCircle' : 'alert'} size={14} title={i.ok ? t('review.ok') : t('review.failed')} />
              </span>
              <span class="pkg-text">
                <span class="truncate">{i.label ?? i.package}</span>
                {i.label ? <span class="pkg-name mono muted truncate">{i.package}</span> : null}
                {i.ok ? null : <span class="muted">{failureText(i)}</span>}
              </span>
            </li>
          ))}
        </ul>
      ) : null}
    </li>
  );
}

export function History() {
  useEffect(() => void loadHistory(), []);
  const list = sessions.value;
  if (!list.length) {
    return (
      <div class="view-body">
        <EmptyState icon="history" title={t('history.empty')} body={t('history.emptyBody')}>
          <Button variant="primary" onClick={() => (page.value = 'apps')}>
            {t('history.toApps')}
          </Button>
        </EmptyState>
      </div>
    );
  }
  return (
    <div class="view-body">
      <PageHeader title={t('history.title')} subtitle={t('history.subtitle')} />
      <ul class="history-list">
        {list.map((s) => (
          <Row key={s.id} session={s} />
        ))}
      </ul>
    </div>
  );
}
