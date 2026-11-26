type SwitchProps = {
  label: string;
  checked: boolean;
  disabled?: boolean;
  compact?: boolean;
  hint?: string;
  onChange: (checked: boolean) => void;
};

export function Switch({ label, checked, disabled, compact = false, hint, onChange }: SwitchProps) {
  return (
    <label className={compact ? "switch switch-compact" : "switch"}>
      <input type="checkbox" role="switch" aria-label={label} checked={checked} disabled={disabled} onChange={(event) => onChange(event.target.checked)} />
      <span className="switch-track" aria-hidden="true" />
      {compact ? null : (
        <span className="switch-text">
          <span className="switch-label">{label}</span>
          {hint ? <span className="switch-hint">{hint}</span> : null}
        </span>
      )}
    </label>
  );
}
