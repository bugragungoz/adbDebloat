/** Every theme as a small window drawn in its own colors. A click changes the theme at once. */
import { t } from '../i18n';
import { THEMES, themeName } from '../lib/themes';
import { arrowKeys } from './Misc';

/** `data-theme` gives the drawing the colors of that theme, whatever the program wears. */
function Picture({ theme, clip }: { theme: string; clip?: boolean }) {
  return (
    <g data-theme={theme} clip-path={clip ? 'inset(0 0 0 50%)' : undefined}>
      <rect width="120" height="58" fill="var(--bg)" />
      <rect x="5" y="12" width="74" height="40" rx="3" fill="var(--code-bg)" />
      <rect x="84" y="12" width="31" height="40" rx="3" fill="var(--surface)" />
      <rect x="5" y="4" width="16" height="5" rx="2.5" fill="var(--accent)" />
      <path d="M11 20h30M11 28h44M11 36h24M11 44h38" stroke="var(--ink)" stroke-width="2" />
      <path d="M62 20h11" stroke="var(--ok)" stroke-width="3" />
      <path d="M62 28h11" stroke="var(--info)" stroke-width="3" />
      <path d="M62 36h11" stroke="var(--caution)" stroke-width="3" />
      <path d="M62 44h11" stroke="var(--warn)" stroke-width="3" />
      <path d="M90 20h18M90 28h12" stroke="var(--muted)" stroke-width="2" />
    </g>
  );
}

export function ThemePicker({ value, onChange }: { value: string; onChange: (theme: string) => void }) {
  const tile = (id: string, name: string, picture: preact.ComponentChildren) => (
    <button key={id} type="button" role="radio" aria-checked={value === id} onClick={() => onChange(id)}>
      <svg viewBox="0 0 120 58" aria-hidden="true">
        {picture}
      </svg>
      <span class="truncate">{name}</span>
    </button>
  );
  return (
    <div class="themes" role="radiogroup" aria-label={t('settings.theme')} onKeyDown={arrowKeys}>
      {tile(
        'system',
        t('settings.themeSystem'),
        <>
          <Picture theme="bugra" />
          <Picture theme="bugra-light" clip />
        </>,
      )}
      {THEMES.map((theme) => tile(theme.id, themeName(theme), <Picture theme={theme.id} />))}
    </div>
  );
}
