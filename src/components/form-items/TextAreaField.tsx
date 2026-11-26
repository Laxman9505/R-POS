import { useId } from "react";
import { Field } from "./Field";

type TextAreaFieldProps = {
  label: string;
  name?: string;
  value?: string;
  placeholder?: string;
  rows?: number;
  maxLength?: number;
  hint?: string;
  tip?: string;
  error?: string;
  isNew?: boolean;
  onChange?: (value: string) => void;
};

export function TextAreaField({ label, name, value, placeholder, rows = 4, maxLength, hint, tip, error, isNew, onChange }: TextAreaFieldProps) {
  const id = useId();

  return (
    <Field label={label} htmlFor={id} hint={hint} tip={tip} error={error} isNew={isNew}>
      <textarea
        id={id}
        className="field-control field-area"
        name={name}
        value={value}
        placeholder={placeholder || label}
        rows={rows}
        maxLength={maxLength}
        onChange={onChange ? (event) => onChange(event.target.value) : undefined}
      />
    </Field>
  );
}
