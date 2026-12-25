import { t } from '../i18n';
import { COMMANDS } from '../state/commands';
import { overlay } from '../state/ui';
import { Dialog } from './Dialog';

/** Keys and what they do; `only` picks a few, in that order. */
export function KeyList({ only }: { only?: string[] }) {
  const list = only ? only.map((id) => COMMANDS.find((c) => c.id === id)!) : COMMANDS.filter((c) => c.keys);
  return (
    <dl class="keys">
      {list.map((c) => [<dt key={c.id}>{c.keys}</dt>, <dd key={`${c.id}-what`}>{t(`commands.${c.id}`)}</dd>])}
    </dl>
  );
}

/** F1: all keys and mouse actions. */
export function KeysDialog() {
  return (
    <Dialog title={t('commands.keys')} size="question" onClose={() => (overlay.value = null)}>
      <KeyList />
      <dl class="keys keys-mouse">
        <dt>Esc</dt>
        <dd>{t('keys.escape')}</dd>
        <dt>{t('keys.rightClick')}</dt>
        <dd>{t('keys.rightClickDoes')}</dd>
        <dt>{t('keys.doubleClick')}</dt>
        <dd>{t('keys.doubleClickDoes')}</dd>
      </dl>
    </Dialog>
  );
}
