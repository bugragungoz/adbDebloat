import type { ComponentChildren } from 'preact';
import { t } from '../i18n';
import { Icon } from './Icon';
import { IconButton } from './IconButton';

/** Says what a view is for and starts it: one filled button, at most one other way. */
export function EmptyState({ icon, title, body, children }: { icon: string; title: string; body?: string; children?: ComponentChildren }) {
  return (
    <div class="empty-state">
      <Icon name={icon} size={36} />
      <h2>{title}</h2>
      {body ? <p>{body}</p> : null}
      {children ? <div class="empty-actions">{children}</div> : null}
    </div>
  );
}

export function Note({ icon = 'info', tone, title, children }: { icon?: string; tone?: 'warn' | 'caution' | 'info'; title: string; children?: ComponentChildren }) {
  return (
    <div class={`bg-note ${tone ? `note-${tone}` : ''}`}>
      <Icon name={icon} size={18} class={tone ? `tone-${tone}` : 'muted'} />
      <p>
        <strong>{title}</strong>
        {children}
      </p>
    </div>
  );
}

export function SearchBox({ value, onInput, placeholder }: { value: string; onInput: (v: string) => void; placeholder: string }) {
  return (
    <label class="search-box">
      <Icon name="search" />
      <input type="search" value={value} placeholder={placeholder} aria-label={placeholder} onInput={(e) => onInput(e.currentTarget.value)} />
      {value ? <IconButton label={t('common.clearSearch')} icon="close" onClick={() => onInput('')} /> : null}
    </label>
  );
}

export function PageHeader({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <header>
      <h1 class="view-title">{title}</h1>
      {subtitle ? <p class="muted page-subtitle">{subtitle}</p> : null}
    </header>
  );
}

export function TextField({ label, value, onInput, placeholder, inputMode, id }: { label: string; value: string; onInput: (v: string) => void; placeholder?: string; inputMode?: 'numeric'; id: string }) {
  return (
    <div class="bg-field">
      <label for={id}>{label}</label>
      <input id={id} class="bg-input mono" value={value} placeholder={placeholder} inputMode={inputMode} spellcheck={false} autocomplete="off" onInput={(e) => onInput(e.currentTarget.value)} />
    </div>
  );
}

/** A thin bar for how far something has come; the text beside it carries the value. */
export function Meter({ value, label }: { value: number; label: string }) {
  const pct = Math.round(Math.max(0, Math.min(1, value)) * 100);
  return (
    <div class="meter" role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}>
      <div class="meter-fill" style={{ width: `${pct}%` }} />
    </div>
  );
}

/** Two to five short values, one of them chosen. */
export function Segmented<T extends string | number>({ label, value, options, onChange }: { label: string; value: T; options: { value: T; label: string }[]; onChange: (v: T) => void }) {
  return (
    <div class="seg" role="radiogroup" aria-label={label} onKeyDown={(e) => arrowKeys(e)}>
      {options.map((o) => (
        <button key={o.value} type="button" role="radio" aria-checked={o.value === value} onClick={() => onChange(o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** Moves the focus among the buttons of a group with the arrow keys, Home and End. */
export function arrowKeys(e: KeyboardEvent & { currentTarget: EventTarget & HTMLElement }): void {
  const items = [...e.currentTarget.querySelectorAll<HTMLElement>('button')];
  const at = items.indexOf(document.activeElement as HTMLElement);
  const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
  const next = e.key === 'Home' ? 0 : e.key === 'End' ? items.length - 1 : step ? (at + step + items.length) % items.length : -1;
  if (next < 0) return;
  e.preventDefault();
  items[next]?.focus();
}
