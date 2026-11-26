import { useEffect, useMemo, useState, type KeyboardEvent } from "react";
import { Button, CheckboxField, SelectField, Switch, TextAreaField, TextField } from "../../components/form-items";
import { ScreenLoader, Sheet, useToast } from "../../components/ui";
import { readApiError } from "../../helpers/apiError";
import { useLocationAccess } from "../../hooks/useLocationAccess";
import { getSettingsFormData, type ValueOption } from "../../services/formDataApi";
import { listItemFields, saveItemFields, type ItemFieldRecord, type ItemFieldSave } from "../../services/settingsApi";
import { lineKey } from "./model";

type Row = ItemFieldSave & { key: string; fieldKey: string; filledCount: number };

type Draft = {
  key: string | null;
  label: string;
  dataType: string;
  appliesTo: string;
  options: string[];
  choice: string;
  hint: string;
  isRequired: boolean;
};

const CHOICE_TYPES = ["select", "multiselect"];

function fromRecord(record: ItemFieldRecord): Row {
  return {
    key: record.id,
    id: record.id,
    fieldKey: record.key,
    source: record.source,
    label: record.label,
    dataType: record.dataType,
    options: record.options,
    appliesTo: record.appliesTo,
    hint: record.hint,
    isVisible: record.isVisible,
    isRequired: record.isRequired,
    filledCount: record.filledCount,
  };
}

function items(count: number) {
  return count === 1 ? "1 item" : `${count.toLocaleString()} items`;
}

function emptyDraft(level: string): Draft {
  return { key: null, label: "", dataType: "text", appliesTo: level, options: [], choice: "", hint: "", isRequired: false };
}

export function ItemFields() {
  const locationAccess = useLocationAccess();
  const toast = useToast();
  const [rows, setRows] = useState<Row[]>([]);
  const [industryName, setIndustryName] = useState<string | null>(null);
  const [types, setTypes] = useState<ValueOption[]>([]);
  const [levels, setLevels] = useState<ValueOption[]>([]);
  const [search, setSearch] = useState("");
  const [ready, setReady] = useState(false);
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [draftErrors, setDraftErrors] = useState<Record<string, string>>({});
  const canEdit = locationAccess.all;

  useEffect(() => {
    let live = true;
    Promise.all([listItemFields(), getSettingsFormData()])
      .then(([list, formData]) => {
        if (!live) {
          return;
        }
        setRows(list.fields.map(fromRecord));
        setIndustryName(list.industryName);
        setTypes(formData.itemFieldTypes);
        setLevels(formData.itemFieldLevels);
        setReady(true);
      })
      .catch((error) => {
        if (live) {
          toast.error(readApiError(error));
          setReady(true);
        }
      });
    return () => {
      live = false;
    };
  }, [toast]);

  const typeLabel = (value: string) => types.find((item) => item.value === value)?.label ?? value;
  const term = search.trim().toLowerCase();
  const shown = useMemo(
    () => rows.filter((row) => !term || row.label.toLowerCase().includes(term) || (row.hint ?? "").toLowerCase().includes(term)),
    [rows, term],
  );

  function update(next: Row[]) {
    setRows(next);
    setDirty(true);
  }

  function patch(key: string, change: Partial<Row>) {
    update(rows.map((row) => (row.key === key ? { ...row, ...change } : row)));
  }

  function move(key: string, step: number) {
    const level = rows.find((row) => row.key === key)?.appliesTo;
    const sameLevel = rows.filter((row) => row.appliesTo === level);
    const position = sameLevel.findIndex((row) => row.key === key);
    const target = sameLevel[position + step];
    if (!target) {
      return;
    }
    const next = [...rows];
    const from = next.findIndex((row) => row.key === key);
    const to = next.findIndex((row) => row.key === target.key);
    [next[from], next[to]] = [next[to], next[from]];
    update(next);
  }

  function openDraft(row?: Row, level = "product") {
    setDraftErrors({});
    setDraft(
      row
        ? { key: row.key, label: row.label, dataType: row.dataType, appliesTo: row.appliesTo, options: row.options, choice: "", hint: row.hint ?? "", isRequired: row.isRequired }
        : emptyDraft(level),
    );
  }

  function addChoice() {
    if (!draft) {
      return;
    }
    const choice = draft.choice.trim();
    if (!choice) {
      return;
    }
    if (draft.options.some((option) => option.toLowerCase() === choice.toLowerCase())) {
      setDraftErrors({ ...draftErrors, options: `${choice} is already a choice.` });
      return;
    }
    setDraft({ ...draft, options: [...draft.options, choice], choice: "" });
    setDraftErrors({ ...draftErrors, options: "" });
  }

  function applyDraft() {
    if (!draft) {
      return;
    }
    const errors: Record<string, string> = {};
    const label = draft.label.trim();
    if (!label) {
      errors.label = "Field name is required.";
    } else if (label.length > 100) {
      errors.label = "Field name is too long.";
    } else if (rows.some((row) => row.key !== draft.key && row.label.toLowerCase() === label.toLowerCase())) {
      errors.label = "Another field already has this name.";
    }
    if (CHOICE_TYPES.includes(draft.dataType) && draft.options.length === 0) {
      errors.options = "Add at least one choice.";
    }
    if (draft.isRequired && draft.dataType === "check") {
      errors.isRequired = "A yes or no tick cannot be required.";
    }
    setDraftErrors(errors);
    if (Object.values(errors).some(Boolean)) {
      return;
    }
    const values = {
      label,
      dataType: draft.dataType,
      appliesTo: draft.appliesTo,
      options: CHOICE_TYPES.includes(draft.dataType) ? draft.options : [],
      hint: draft.hint.trim() || null,
      isRequired: draft.isRequired,
    };
    const next: Row[] = draft.key
      ? rows.map((row) => (row.key === draft.key ? { ...row, ...values } : row))
      : [...rows, { ...values, key: lineKey(), fieldKey: "", source: "custom", isVisible: true, filledCount: 0 }];
    void persist(next, draft.key ? `${label} updated.` : `${label} added. It now shows on every product's Industry details tab.`).then((saved) => {
      if (saved) {
        setDraft(null);
      }
    });
  }

  function submit() {
    void persist(rows, "Item fields saved.");
  }

  function persist(next: Row[], message: string) {
    setSaving(true);
    return saveItemFields(
      next.map((row) => ({
        id: row.id,
        source: row.source,
        label: row.label,
        dataType: row.dataType,
        options: row.options,
        appliesTo: row.appliesTo,
        hint: row.hint,
        isVisible: row.isVisible,
        isRequired: row.isVisible && row.isRequired,
      })),
    )
      .then((list) => {
        setRows(list.fields.map(fromRecord));
        setDirty(false);
        toast.success(message);
        return true;
      })
      .catch((error) => {
        const text = readApiError(error);
        toast.error(text);
        setDraftErrors((current) => ({ ...current, form: text }));
        return false;
      })
      .finally(() => setSaving(false));
  }

  if (!ready) {
    return <ScreenLoader label="Loading item fields" />;
  }

  const editing = draft?.key ? rows.find((row) => row.key === draft.key) : null;
  const lockedShape = Boolean(editing && editing.filledCount > 0);

  return (
    <>
      <div className="list-tools">
        <label className="search-field">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
            <circle cx="11" cy="11" r="7" />
            <path d="M20 20l-3.5-3.5" strokeLinecap="round" />
          </svg>
          <input value={search} placeholder="Search fields" aria-label="Search fields" onChange={(event) => setSearch(event.target.value)} />
        </label>
        {canEdit ? (
          <div className="heading-actions">
            <Button icon="add" variant="secondary" onClick={() => openDraft()}>
              Add your own field
            </Button>
            <Button variant="primary" loading={saving} disabled={!dirty} onClick={submit}>
              Save
            </Button>
          </div>
        ) : null}
      </div>
      <p className="calc-line list-note">
        Extra details your items carry, shown on the product's Industry details tab.{" "}
        {industryName ? `The ${industryName} fields come with your industry. ` : ""}
        Turn off what you don't use, make what matters required, and add your own. Hiding a field keeps what's already saved.
        {dirty ? " You have unsaved changes." : ""}
      </p>

      {levels.map((level) => {
        const group = shown.filter((row) => row.appliesTo === level.value);
        const all = rows.filter((row) => row.appliesTo === level.value);
        if (all.length === 0 && level.value !== "product") {
          return null;
        }
        return (
          <section key={level.value} className="field-group">
            <header>
              <h2>Filled in on {level.label.toLowerCase()}</h2>
              <span>
                {all.filter((row) => row.isVisible).length} shown · {all.filter((row) => row.isVisible && row.isRequired).length} required
              </span>
            </header>
            {group.length === 0 ? (
              <p className="field-empty">{term ? "No fields match that search." : "No fields here yet."}</p>
            ) : (
              <ul className="field-list">
                {group.map((row, index) => (
                  <li key={row.key} className={row.isVisible ? "field-row" : "field-row is-hidden"}>
                    {canEdit && !term ? (
                      <span className="field-order">
                        <button type="button" aria-label={`Move ${row.label} up`} disabled={index === 0} onClick={() => move(row.key, -1)}>
                          ↑
                        </button>
                        <button type="button" aria-label={`Move ${row.label} down`} disabled={index === group.length - 1} onClick={() => move(row.key, 1)}>
                          ↓
                        </button>
                      </span>
                    ) : null}
                    <span className="field-main">
                      <span className="field-name">
                        {row.label}
                        <span className={row.source === "custom" ? "field-source is-custom" : "field-source"}>{row.source === "custom" ? "Your field" : industryName ?? "Industry"}</span>
                      </span>
                      <span className="field-meta">
                        {typeLabel(row.dataType)}
                        {row.options.length > 0 ? ` · ${row.options.slice(0, 4).join(", ")}${row.options.length > 4 ? ` +${row.options.length - 4}` : ""}` : ""}
                        {` · ${row.filledCount > 0 ? `filled in on ${items(row.filledCount)}` : "not used yet"}`}
                      </span>
                      {row.hint ? <span className="field-hint">{row.hint}</span> : null}
                    </span>
                    <span className="field-switches">
                      <Switch label="Show" checked={row.isVisible} disabled={!canEdit} onChange={(isVisible) => patch(row.key, { isVisible, isRequired: isVisible && row.isRequired })} />
                      <Switch
                        label="Required"
                        checked={row.isVisible && row.isRequired}
                        disabled={!canEdit || !row.isVisible || row.dataType === "check"}
                        onChange={(isRequired) => patch(row.key, { isRequired })}
                      />
                    </span>
                    {canEdit && row.source === "custom" ? (
                      <span className="field-actions">
                        <button type="button" className="text-btn" onClick={() => openDraft(row)}>
                          Edit
                        </button>
                        {row.filledCount === 0 ? (
                          <button type="button" className="text-btn" onClick={() => update(rows.filter((item) => item.key !== row.key))}>
                            Remove
                          </button>
                        ) : null}
                      </span>
                    ) : null}
                  </li>
                ))}
              </ul>
            )}
            {canEdit ? (
              <button type="button" className="text-btn field-add" onClick={() => openDraft(undefined, level.value)}>
                + Add a field for {level.label.toLowerCase()}
              </button>
            ) : null}
          </section>
        );
      })}

      <p className="calc-line list-note">
        A required field must be filled in before a product can be saved, including in Quick add. Products already missing it are listed in Products › Missing details.
      </p>

      <Sheet
        open={Boolean(draft)}
        title={draft?.key ? "Edit your field" : "Add your own field"}
        description="It appears on every product's Industry details tab, in Quick add when required, and in Missing details."
        onClose={() => setDraft(null)}
        footer={
          <>
            <Button variant="secondary" onClick={() => setDraft(null)}>
              Cancel
            </Button>
            <Button variant="primary" loading={saving} onClick={applyDraft}>
              {draft?.key ? "Save field" : "Add field"}
            </Button>
          </>
        }
      >
        {draft ? (
          <div className="form">
            <TextField label="Field name" placeholder="For example Shelf zone" maxLength={100} autoFocus value={draft.label} error={draftErrors.label} onChange={(label) => setDraft({ ...draft, label })} />
            <div className="form-row">
              <SelectField
                label="Kind of field"
                value={draft.dataType}
                options={types}
                hint={lockedShape ? `Filled in on ${items(editing!.filledCount)}, so its kind can't change.` : undefined}
                onChange={(dataType) => (lockedShape ? undefined : setDraft({ ...draft, dataType, isRequired: dataType === "check" ? false : draft.isRequired }))}
              />
              <SelectField
                label="Filled in on"
                value={draft.appliesTo}
                options={levels}
                onChange={(appliesTo) => (lockedShape ? undefined : setDraft({ ...draft, appliesTo }))}
              />
            </div>
            {CHOICE_TYPES.includes(draft.dataType) ? (
              <div
                className="field-choices"
                onKeyDown={(event: KeyboardEvent) => {
                  if (event.key === "Enter" && (event.target as HTMLElement).tagName === "INPUT") {
                    event.preventDefault();
                    addChoice();
                  }
                }}
              >
                <div className="form-row align-end">
                  <TextField
                    label="Choices"
                    placeholder="Type a choice and press Enter"
                    value={draft.choice}
                    error={draftErrors.options}
                    onChange={(choice) => setDraft({ ...draft, choice })}
                  />
                  <Button variant="secondary" onClick={addChoice}>
                    Add choice
                  </Button>
                </div>
                <div className="chip-row">
                  {draft.options.map((option) => (
                    <span key={option} className="chip">
                      {option}
                      <button type="button" aria-label={`Remove ${option}`} onClick={() => setDraft({ ...draft, options: draft.options.filter((item) => item !== option) })}>
                        ×
                      </button>
                    </span>
                  ))}
                </div>
              </div>
            ) : null}
            <TextAreaField label="Help text" placeholder="Shown under the field, for example where to find it" maxLength={300} rows={2} value={draft.hint} onChange={(hint) => setDraft({ ...draft, hint })} />
            <CheckboxField label="Required" checked={draft.isRequired} onChange={(isRequired) => setDraft({ ...draft, isRequired: draft.dataType === "check" ? false : isRequired })} />
            {draftErrors.isRequired ? <p className="field-error">{draftErrors.isRequired}</p> : null}
            {draftErrors.form ? <p className="field-error">{draftErrors.form}</p> : null}
          </div>
        ) : null}
      </Sheet>
    </>
  );
}
