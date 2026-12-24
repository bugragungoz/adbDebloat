export interface SwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  /** What off means, or what it affects. */
  hint?: string;
}

/** On or off, at once. */
export function Switch({ checked, onChange, label, hint }: SwitchProps) {
  return (
    <button type="button" role="switch" class="switch-row" aria-checked={checked} aria-label={label} onClick={() => onChange(!checked)}>
      <span class="switch-track" aria-hidden="true" />
      <span>
        <span class="switch-text">{label}</span>
        {hint ? <span class="note">{hint}</span> : null}
      </span>
    </button>
  );
}

export interface CheckboxProps {
  checked: boolean;
  indeterminate?: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  disabled?: boolean;
}

/** Checkbox (added): picks a row; the label is for a screen reader. */
export function Checkbox({ checked, indeterminate, onChange, label, disabled }: CheckboxProps) {
  return (
    <label class="checkbox" onClick={(e) => e.stopPropagation()}>
      <input
        type="checkbox"
        checked={checked}
        disabled={disabled}
        ref={(el) => {
          if (el) el.indeterminate = !!indeterminate;
        }}
        onChange={(e) => onChange((e.currentTarget as HTMLInputElement).checked)}
        aria-label={label}
      />
    </label>
  );
}
