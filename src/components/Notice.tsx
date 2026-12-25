import { t } from '../i18n';
import { currentToast, dismissToast, holdToast } from '../state/toasts';
import { Icon } from './Icon';
import { IconButton } from './IconButton';

const TONE_ICON = { info: 'info', ok: 'checkCircle', warn: 'alert' } as const;

/** What just happened, above the status bar, with Undo when there is a way back. */
export function Notice() {
  const s = currentToast.value;
  return (
    <div class="toast-place" role="status" aria-live="polite">
      {s ? (
        <div class="toast" key={s.id} onMouseEnter={() => holdToast(true)} onMouseLeave={() => holdToast(false)} onFocusIn={() => holdToast(true)} onFocusOut={() => holdToast(false)}>
          <Icon name={TONE_ICON[s.tone]} class={`tone-${s.tone}`} />
          <p>{s.message}</p>
          {s.actionLabel ? (
            <button
              type="button"
              class="toast-action"
              onClick={() => {
                dismissToast();
                s.onAction?.();
              }}
            >
              {s.actionLabel}
            </button>
          ) : null}
          <IconButton label={t('common.close')} icon="close" onClick={dismissToast} />
        </div>
      ) : null}
    </div>
  );
}
