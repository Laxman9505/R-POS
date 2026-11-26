import { CheckboxField, NewTag, SelectField, TextAreaField, TextField } from "../../components/form-items";
import { isNewField } from "../../constants/newFields";
import type { IndustryFieldDefinition, IndustryFieldLevel } from "../../services/formDataApi";
import { SectionError } from "./bits";
import { fieldsForLevel, type IndustryDraft } from "./model";

type IndustryFieldsProps = {
  fields: IndustryFieldDefinition[];
  industryName?: string | null;
  level: IndustryFieldLevel;
  values: IndustryDraft;
  error?: string;
  emptyText: string;
  onChange: (values: IndustryDraft) => void;
};

export function IndustryFields({ fields, industryName, level, values, error, emptyText, onChange }: IndustryFieldsProps) {
  const shown = fieldsForLevel(fields, level).sort((left, right) => left.sortOrder - right.sortOrder);
  if (shown.length === 0) {
    return <p className="calc-line">{emptyText}</p>;
  }

  function set(key: string, value: string | boolean | string[]) {
    onChange({ ...values, [key]: value });
  }

  return (
    <div className="form">
      <SectionError message={error} />
      {industryName && shown.some((field) => field.source !== "custom") ? <p className="form-subhead">{industryName}</p> : null}
      {shown
        .filter((field) => field.source !== "custom")
        .map((field) => (
          <IndustryInput key={field.id} field={field} value={values[field.key]} onChange={(value) => set(field.key, value)} />
        ))}
      {shown.some((field) => field.source === "custom") ? <p className="form-subhead">Your fields</p> : null}
      {shown
        .filter((field) => field.source === "custom")
        .map((field) => (
          <IndustryInput key={field.id} field={field} value={values[field.key]} onChange={(value) => set(field.key, value)} />
        ))}
    </div>
  );
}

type IndustryInputProps = {
  field: IndustryFieldDefinition;
  value: string | boolean | string[] | undefined;
  onChange: (value: string | boolean | string[]) => void;
};

function IndustryInput({ field, value, onChange }: IndustryInputProps) {
  const tip = field.hint || undefined;
  const label = field.isRequired ? `${field.label} *` : field.label;
  const textValue = typeof value === "string" ? value : "";
  const isNew = isNewField(field.key);

  if (field.dataType === "check") {
    return <CheckboxField label={label} tip={tip} isNew={isNew} checked={value === true} onChange={onChange} />;
  }

  if (field.dataType === "multiselect") {
    const selected = Array.isArray(value) ? value : [];
    return (
      <div>
        <p className="form-subhead">
          {label} {isNew ? <NewTag /> : null}
        </p>
        <div className="check-grid">
          {field.options.map((option) => (
            <CheckboxField
              key={option}
              label={option}
              checked={selected.includes(option)}
              onChange={(checked) => onChange(checked ? [...selected, option] : selected.filter((item) => item !== option))}
            />
          ))}
        </div>
      </div>
    );
  }

  if (field.dataType === "select") {
    return (
      <SelectField
        label={label}
        tip={tip}
        isNew={isNew}
        value={textValue}
        options={[{ value: "", label: "Not set" }, ...field.options.map((option) => ({ value: option, label: option }))]}
        onChange={onChange}
      />
    );
  }

  if (field.dataType === "textarea") {
    return <TextAreaField label={label} tip={tip} isNew={isNew} placeholder={field.label} value={textValue} maxLength={4000} onChange={onChange} />;
  }

  return (
    <TextField
      label={label}
      tip={tip}
      isNew={isNew}
      placeholder={field.dataType === "number" ? "0" : field.label}
      type={field.dataType === "number" ? "number" : field.dataType === "date" ? "date" : "text"}
      value={textValue}
      maxLength={field.dataType === "number" || field.dataType === "date" ? undefined : 500}
      onChange={onChange}
    />
  );
}
