import { useId, useState } from "react";
import { Field } from "./Field";

type PasswordFieldProps = {
  label: string;
  name?: string;
  value?: string;
  placeholder?: string;
  required?: boolean;
  minLength?: number;
  autoComplete?: string;
  autoFocus?: boolean;
  hint?: string;
  error?: string;
  onChange?: (value: string) => void;
};

export function PasswordField({ label, name, value, placeholder, required, minLength, autoComplete = "current-password", autoFocus, hint, error, onChange }: PasswordFieldProps) {
  const id = useId();
  const [visible, setVisible] = useState(false);

  return (
    <Field label={label} htmlFor={id} hint={hint} error={error}>
      <div className="field-control field-control-split">
        <input
          id={id}
          type={visible ? "text" : "password"}
          name={name}
          value={value}
          placeholder={placeholder || label}
          required={required}
          minLength={minLength}
          autoComplete={autoComplete}
          autoFocus={autoFocus}
          onChange={onChange ? (event) => onChange(event.target.value) : undefined}
        />
        <button type="button" className="field-addon" onClick={() => setVisible((current) => !current)}>
          {visible ? "Hide" : "Show"}
        </button>
      </div>
    </Field>
  );
}
