import { useEffect, useState } from "react";
import { Button, CheckboxField, TextField } from "../../components/form-items";
import { ScreenLoader, useToast } from "../../components/ui";
import { readApiError } from "../../helpers/apiError";
import type { NamedItem, NamedRecord } from "../../services/settingsApi";
import { duplicateIndexes, lineKey, requireName } from "./model";
import { useLocationAccess } from "../../hooks/useLocationAccess";

type Row = {
  key: string;
  id?: string;
  name: string;
  isActive: boolean;
};

type NamedListProps = {
  intro: string;
  addLabel: string;
  namePlaceholder: string;
  emptyName: string;
  longName: string;
  duplicateName: string;
  savedMessage: string;
  loadingLabel: string;
  load: () => Promise<NamedRecord[]>;
  save: (items: NamedItem[]) => Promise<NamedRecord[]>;
};

function emptyRow(): Row {
  return { key: lineKey(), name: "", isActive: true };
}

function fromRecord(record: NamedRecord): Row {
  return { key: record.id, id: record.id, name: record.name, isActive: record.isActive };
}

function shown(records: NamedRecord[]) {
  const next = records.map(fromRecord);
  return next.length > 0 ? next : [emptyRow()];
}

export function NamedList({ intro, addLabel, namePlaceholder, emptyName, longName, duplicateName, savedMessage, loadingLabel, load, save }: NamedListProps) {
  const locationAccess = useLocationAccess();
  const toast = useToast();
  const [rows, setRows] = useState<Row[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [ready, setReady] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let live = true;
    load()
      .then((records) => {
        if (live) {
          setRows(shown(records));
          setReady(true);
        }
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
  }, [load, toast]);

  function submit() {
    const filled = rows.filter((row) => row.name.trim());
    const next: Record<string, string> = {};
    const duplicates = duplicateIndexes(filled.map((row) => row.name));
    filled.forEach((row, index) => {
      const message = requireName(row.name, emptyName, longName);
      if (message) {
        next[row.key] = message;
      } else if (duplicates.has(index)) {
        next[row.key] = duplicateName;
      }
    });
    setErrors(next);
    if (Object.keys(next).length > 0) {
      return;
    }

    setSaving(true);
    save(filled.map((row) => ({ id: row.id, name: row.name.trim(), isActive: row.isActive })))
      .then((records) => {
        setRows(shown(records));
        toast.success(savedMessage);
        setSaving(false);
      })
      .catch((error) => {
        toast.error(readApiError(error));
        setSaving(false);
      });
  }

  if (!ready) {
    return <ScreenLoader label={loadingLabel} />;
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
    >
      <div className="list-tools">
        <p className="calc-line">{intro}</p>
        {locationAccess.all ? (
          <Button variant="primary" type="submit" loading={saving}>
            Save
          </Button>
        ) : null}
      </div>
      <section className="editor-panel">
        <div className="form setup-form">
          {rows.map((row) => (
            <div className="line-card" key={row.key}>
              <div className="setup-row">
                <div className="form-row align-end">
                  <TextField
                    label="Name"
                    placeholder={namePlaceholder}
                    value={row.name}
                    maxLength={200}
                    error={errors[row.key]}
                    onChange={(name) => setRows(rows.map((item) => (item.key === row.key ? { ...item, name } : item)))}
                  />
                  <CheckboxField
                    label="Active"
                    checked={row.isActive}
                    onChange={(isActive) => setRows(rows.map((item) => (item.key === row.key ? { ...item, isActive } : item)))}
                  />
                </div>
                <div className="line-card-actions">
                  <button
                    type="button"
                    className="text-btn"
                    onClick={() => {
                      const next = rows.filter((item) => item.key !== row.key);
                      setRows(next.length > 0 ? next : [emptyRow()]);
                    }}
                  >
                    Remove
                  </button>
                </div>
              </div>
            </div>
          ))}
          {locationAccess.all ? (
            <Button variant="secondary" onClick={() => setRows([...rows, { key: lineKey(), name: "", isActive: true }])}>
              {addLabel}
            </Button>
          ) : null}
        </div>
      </section>
    </form>
  );
}
