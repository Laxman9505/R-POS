type CellInputProps = {
  label: string;
  value: string;
  placeholder?: string;
  disabled?: boolean;
  onChange: (value: string) => void;
};

export function CellInput({ label, value, placeholder, disabled, onChange }: CellInputProps) {
  return (
    <input
      className="cell-input"
      type="number"
      min="0"
      step="any"
      inputMode="decimal"
      aria-label={label}
      value={value}
      placeholder={placeholder}
      disabled={disabled}
      onChange={(event) => onChange(event.target.value)}
    />
  );
}
