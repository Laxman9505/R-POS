import { useId, type InputHTMLAttributes } from "react";
import { Field } from "./Field";

type TextFieldProps = {
  label: string;
  name?: string;
  type?: "text" | "email" | "password" | "tel" | "number" | "date" | "time";
  value?: string;
  placeholder?: string;
  required?: boolean;
  autoFocus?: boolean;
  readOnly?: boolean;
  autoComplete?: string;
  inputMode?: InputHTMLAttributes<HTMLInputElement>["inputMode"];
  maxLength?: number;
  hint?: string;
  tip?: string;
  error?: string;
  isNew?: boolean;
  onChange?: (value: string) => void;
};

export function TextField({
  label,
  name,
  type = "text",
  value,
  placeholder,
  required,
  autoFocus,
  readOnly,
  autoComplete,
  inputMode,
  maxLength,
  hint,
  tip,
  error,
  isNew,
  onChange,
}: TextFieldProps) {
  const id = useId();

  return (
    <Field label={label} htmlFor={id} hint={hint} tip={tip} error={error} isNew={isNew}>
      <input
        id={id}
        className="field-control"
        type={type}
        name={name}
        value={value}
        placeholder={placeholder || label}
        required={required}
        autoFocus={autoFocus}
        readOnly={readOnly}
        autoComplete={autoComplete}
        inputMode={inputMode}
        maxLength={maxLength}
        onChange={onChange ? (event) => onChange(event.target.value) : undefined}
      />
    </Field>
  );
}
