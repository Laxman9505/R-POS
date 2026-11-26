import { FieldTip, NewTag } from "./Field";

type CheckboxFieldProps = {
  label: string;
  checked: boolean;
  tip?: string;
  isNew?: boolean;
  onChange: (checked: boolean) => void;
};

export function CheckboxField({ label, checked, tip, isNew, onChange }: CheckboxFieldProps) {
  return (
    <span className={isNew ? "check-field field-added" : "check-field"}>
      <label>
        <input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} />
        {label}
      </label>
      {isNew ? <NewTag /> : null}
      {tip ? <FieldTip text={tip} /> : null}
    </span>
  );
}
