import { useId } from "react";
import { Field } from "./Field";

type SelectOption = string | { value: string; label: string };

type SelectFieldProps = {
  label: string;
  name?: string;
  value: string;
  options: readonly SelectOption[];
  placeholder?: string;
  hint?: string;
  tip?: string;
  error?: string;
  isNew?: boolean;
  onChange: (value: string) => void;
};

function optionValue(option: SelectOption) {
  return typeof option === "string" ? option : option.value;
}

function optionLabel(option: SelectOption) {
  return typeof option === "string" ? option : option.label;
}

export function SelectField({ label, name, value, options, placeholder, hint, tip, error, isNew, onChange }: SelectFieldProps) {
  const id = useId();
  const place = placeholder || `Select ${label.toLowerCase()}`;
  const hasEmpty = options.some((option) => optionValue(option) === "");
  const shown = hasEmpty ? options : [{ value: "", label: place }, ...options];

  return (
    <Field label={label} htmlFor={id} hint={hint} tip={tip} error={error} isNew={isNew}>
      <select id={id} className="field-control" name={name} value={value} onChange={(event) => onChange(event.target.value)}>
        {shown.map((option) => (
          <option key={optionValue(option) || "placeholder"} value={optionValue(option)}>
            {optionLabel(option)}
          </option>
        ))}
      </select>
    </Field>
  );
}
