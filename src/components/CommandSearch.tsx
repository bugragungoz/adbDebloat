/** Ctrl+K: every command and every setting by its name, or by another word for it. */
import { useMemo, useRef, useState } from 'preact/hooks';
import { t } from '../i18n';
import { COMMANDS, openSettings, SETTINGS } from '../state/commands';
import { overlay } from '../state/ui';
import { Icon } from './Icon';
import { useModal } from './modal';

interface Found {
  id: string;
  label: string;
  /** Its key, or where it is. */
  where: string;
  words: string;
  off?: string | undefined;
  run: () => void;
}

const fold = (s: string) => s.toLocaleLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/ı/g, 'i');

function everything(): Found[] {
  return [
    ...COMMANDS.filter((c) => c.id !== 'find').map((c) => ({
      id: c.id,
      label: t(`commands.${c.id}`),
      where: c.keys ?? t(c.id === 'update' ? 'settings.about' : 'commands.inMenu'),
      words: t(`commands.words.${c.id}`),
      off: c.off?.(),
      run: c.run,
    })),
    ...SETTINGS.map((s) => ({
      id: `setting-${s.id}`,
      label: t(`settings.${s.id}`),
      where: t('commands.settings'),
      words: `${t(`settings.${s.section}`)} ${t(`settings.words.${s.id}`)}`,
      run: () => openSettings(s.section),
    })),
  ];
}

export function CommandSearch() {
  const ref = useRef<HTMLDivElement>(null);
  const [query, setQuery] = useState('');
  const [at, setAt] = useState(0);
  const close = () => (overlay.value = null);
  useModal(ref, close, false, 'input');
  const all = useMemo(everything, []);
  const parts = fold(query).split(/\s+/).filter(Boolean);
  const inName = (f: Found) => parts.every((p) => fold(f.label).includes(p));
  const found = all.filter((f) => parts.every((p) => fold(`${f.label} ${f.words}`).includes(p))).sort((a, b) => Number(inName(b)) - Number(inName(a)));
  const run = (f: Found | undefined) => {
    if (!f || f.off) return;
    close();
    f.run();
  };
  return (
    <div class="bg-scrim palette-scrim" onMouseDown={(e) => { if (e.target === e.currentTarget) close(); }}>
      <div ref={ref} class="dialog-frame palette" role="dialog" aria-modal="true" aria-label={t('commands.find')}>
        <div class="palette-field">
          <Icon name="search" />
          <input
            class="bg-input"
            role="combobox"
            aria-expanded="true"
            aria-controls="palette-list"
            aria-activedescendant={found[at] ? `palette-${found[at].id}` : undefined}
            aria-label={t('commands.find')}
            placeholder={t('commands.placeholder')}
            value={query}
            spellcheck={false}
            autocomplete="off"
            onInput={(e) => {
              setQuery(e.currentTarget.value);
              setAt(0);
            }}
            onKeyDown={(e) => {
              const step = { ArrowDown: 1, ArrowUp: -1 }[e.key];
              if (step && found.length) {
                const next = (at + step + found.length) % found.length;
                setAt(next);
                document.getElementById(`palette-${found[next]!.id}`)?.scrollIntoView({ block: 'nearest' });
              } else if (e.key === 'Enter') run(found[at]);
              else return;
              e.preventDefault();
            }}
          />
        </div>
        <div class="palette-list" id="palette-list" role="listbox" aria-label={t('commands.find')}>
          {found.map((f, i) => (
            <button key={f.id} id={`palette-${f.id}`} type="button" role="option" tabIndex={-1} aria-selected={i === at} aria-disabled={f.off ? 'true' : undefined} title={f.off} class={`menu-item ${i === at ? 'is-on' : ''}`} onClick={() => run(f)}>
              <span>{f.label}</span>
              <kbd>{f.where}</kbd>
            </button>
          ))}
          {found.length ? null : <p class="palette-none">{t('commands.none')}</p>}
        </div>
      </div>
    </div>
  );
}
