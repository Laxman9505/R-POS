import { useEffect, useState } from "react";
import { Button, CheckboxField, SelectField, TextField } from "../../components/form-items";
import { ScreenLoader, useToast } from "../../components/ui";
import { readApiError } from "../../helpers/apiError";
import { listOrderTypes, saveOrderTypes, type OrderTypeRecord } from "../../services/settingsApi";
import { getSettingsFormData, type NamedOption } from "../../services/formDataApi";
import { duplicateIndexes, lineKey, requireName } from "./model";
import { useLocationAccess } from "../../hooks/useLocationAccess";

type Row = {
  key: string;
  id?: string;
  name: string;
  code: string;
  isActive: boolean;
  isDefault: boolean;
  channelId: string;
  askCustomer: boolean;
};

function emptyRow(): Row {
  return { key: lineKey(), name: "", code: "", isActive: true, isDefault: true, channelId: "", askCustomer: false };
}

function fromRecord(record: OrderTypeRecord): Row {
  return {
    key: record.id,
    id: record.id,
    name: record.name,
    code: record.code || "",
    isActive: record.isActive,
    isDefault: record.isDefault,
    channelId: record.channelId || "",
    askCustomer: record.askCustomer,
  };
}

function shown(records: OrderTypeRecord[]) {
  const next = records.map(fromRecord);
  return next.length > 0 ? next : [emptyRow()];
}

export function OrderTypes() {
  const locationAccess = useLocationAccess();
  const toast = useToast();
  const [rows, setRows] = useState<Row[]>([]);
  const [channels, setChannels] = useState<NamedOption[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [ready, setReady] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let live = true;
    Promise.all([listOrderTypes(), getSettingsFormData()])
      .then(([records, formData]) => {
        if (!live) {
          return;
        }
        setRows(shown(records));
        setChannels(formData.channels);
        setReady(true);
      })
      .catch((error) => {
        if (!live) {
          return;
        }
        toast.error(readApiError(error));
        setReady(true);
      });
    return () => {
      live = false;
    };
  }, [toast]);

  function submit() {
    const next: Record<string, string> = {};
    if (rows.length === 0) {
      next.list = "Keep at least one order type.";
    } else if (rows.filter((row) => row.isDefault).length !== 1) {
      next.list = "Choose one default order type.";
    }
    const nameDuplicates = duplicateIndexes(rows.map((row) => row.name));
    const codeDuplicates = duplicateIndexes(rows.map((row) => row.code));
    rows.forEach((row, index) => {
      const message = requireName(row.name, "Order type name is required.", "Order type name is too long.");
      if (message) {
        next[`${row.key}-name`] = message;
      } else if (nameDuplicates.has(index)) {
        next[`${row.key}-name`] = "Each order type must be unique.";
      }
      if (row.code.trim().length > 50) {
        next[`${row.key}-code`] = "Order type code is too long.";
      } else if (codeDuplicates.has(index)) {
        next[`${row.key}-code`] = "Each order type code must be unique.";
      }
    });
    setErrors(next);
    if (Object.keys(next).length > 0) {
      return;
    }

    setSaving(true);
    saveOrderTypes(
      rows.map((row) => ({
        id: row.id,
        name: row.name.trim(),
        code: row.code.trim() || null,
        isActive: row.isActive,
        isDefault: row.isDefault,
        channelId: row.channelId || null,
        askCustomer: row.askCustomer,
      })),
    )
      .then((records) => {
        setRows(shown(records));
        toast.success("Order types saved.");
        setSaving(false);
      })
      .catch((error) => {
        toast.error(readApiError(error));
        setSaving(false);
      });
  }

  function chooseDefault(key: string) {
    setRows(rows.map((row) => ({ ...row, isDefault: row.key === key })));
  }

  if (!ready) {
    return <ScreenLoader label="Loading order types" />;
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
    >
      <div className="list-tools">
        <p className="calc-line">How a sale is taken, such as in store or delivery. Keep one default.</p>
        {locationAccess.all ? (
          <Button variant="primary" type="submit" loading={saving}>
            Save
          </Button>
        ) : null}
      </div>
      <section className="editor-panel">
        <div className="form setup-form">
          {errors.list ? <p className="field-error">{errors.list}</p> : null}
          {rows.map((row) => (
            <div className="line-card" key={row.key}>
              <div className="setup-row">
                <div className="form-row">
                  <TextField
                    label="Name"
                    placeholder="Order type"
                    value={row.name}
                    maxLength={200}
                    error={errors[`${row.key}-name`]}
                    onChange={(name) => setRows(rows.map((item) => (item.key === row.key ? { ...item, name } : item)))}
                  />
                  <TextField
                    label="Code"
                    placeholder="in_store"
                    tip="Optional. Stored in lowercase. Each code is used once."
                    value={row.code}
                    maxLength={50}
                    error={errors[`${row.key}-code`]}
                    onChange={(code) => setRows(rows.map((item) => (item.key === row.key ? { ...item, code } : item)))}
                  />
                </div>
                <div className="line-card-actions">
                  {rows.length > 1 ? (
                    <button type="button" className="text-btn" onClick={() => setRows(rows.filter((item) => item.key !== row.key))}>
                      Remove
                    </button>
                  ) : null}
                </div>
              </div>
              <div className="form-row align-end">
                <SelectField
                  label="Channel"
                  value={row.channelId}
                  options={[{ value: "", label: "Every channel" }, ...channels.map((item) => ({ value: item.id, label: item.name }))]}
                  onChange={(channelId) => setRows(rows.map((item) => (item.key === row.key ? { ...item, channelId } : item)))}
                />
                <CheckboxField label="Active" checked={row.isActive} onChange={(isActive) => setRows(rows.map((item) => (item.key === row.key ? { ...item, isActive } : item)))} />
              </div>
              <div className="form-row align-end">
                <CheckboxField
                  label="Default"
                  tip="New sales start as this order type. Only one default is kept."
                  checked={row.isDefault}
                  onChange={() => chooseDefault(row.key)}
                />
                <CheckboxField
                  label="Ask for a customer"
                  tip="Ask who the customer is before the sale is finished."
                  checked={row.askCustomer}
                  onChange={(askCustomer) => setRows(rows.map((item) => (item.key === row.key ? { ...item, askCustomer } : item)))}
                />
              </div>
            </div>
          ))}
          {locationAccess.all ? (
            <Button variant="secondary" onClick={() => setRows([...rows, { ...emptyRow(), isDefault: false }])}>
              Add order type
            </Button>
          ) : null}
        </div>
      </section>
    </form>
  );
}
