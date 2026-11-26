import { useEffect, useState } from "react";
import { Button, CheckboxField, SelectField, TextField } from "../../components/form-items";
import { ScreenLoader, useToast } from "../../components/ui";
import { readApiError } from "../../helpers/apiError";
import { listUnits, saveUnits, type UnitRecord } from "../../services/settingsApi";
import { getSettingsFormData, type UnitKindOption } from "../../services/formDataApi";
import { duplicateIndexes, lineKey, requireName } from "./model";
import { useLocationAccess } from "../../hooks/useLocationAccess";

type Row = {
  key: string;
  id?: string;
  name: string;
  symbol: string;
  kind: string;
  factor: string;
  isActive: boolean;
  isDefault: boolean;
  skuCount: number;
  savedFactor: string;
};

const PACK = "pack";

function emptyRow(): Row {
  return { key: lineKey(), name: "", symbol: "", kind: PACK, factor: "", isActive: true, isDefault: false, skuCount: 0, savedFactor: "" };
}

function fromRecord(record: UnitRecord): Row {
  const factor = record.factor == null ? "" : String(Number(record.factor));
  return {
    key: record.id,
    id: record.id,
    name: record.name,
    symbol: record.symbol,
    kind: record.kind,
    factor,
    isActive: record.isActive,
    isDefault: record.isDefault,
    skuCount: record.skuCount,
    savedFactor: factor,
  };
}

function skus(count: number) {
  return count === 1 ? "1 SKU" : `${count} SKUs`;
}

export function Units() {
  const locationAccess = useLocationAccess();
  const toast = useToast();
  const [rows, setRows] = useState<Row[]>([]);
  const [kinds, setKinds] = useState<UnitKindOption[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [ready, setReady] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let live = true;
    Promise.all([listUnits(), getSettingsFormData()])
      .then(([records, formData]) => {
        if (!live) {
          return;
        }
        setRows(records.map(fromRecord));
        setKinds(formData.unitKinds);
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

  function baseOf(kind: string) {
    return kinds.find((item) => item.value === kind)?.base ?? null;
  }

  function patch(key: string, change: Partial<Row>) {
    setRows(rows.map((row) => (row.key === key ? { ...row, ...change } : row)));
  }

  function submit() {
    const next: Record<string, string> = {};
    if (rows.length === 0) {
      next.list = "Keep at least one unit.";
    } else if (rows.filter((row) => row.isDefault).length !== 1) {
      next.list = "Choose one default unit.";
    } else if (rows.some((row) => row.isDefault && !row.isActive)) {
      next.list = "The default unit must be active.";
    }
    const nameDuplicates = duplicateIndexes(rows.map((row) => row.name));
    rows.forEach((row, index) => {
      const name = requireName(row.name, "Unit name is required.", "Unit name is too long.");
      if (name) {
        next[`${row.key}-name`] = name;
      } else if (row.name.trim().length > 40) {
        next[`${row.key}-name`] = "Unit name is too long.";
      } else if (nameDuplicates.has(index)) {
        next[`${row.key}-name`] = "Each unit must be unique.";
      }
      if (!row.symbol.trim()) {
        next[`${row.key}-symbol`] = "Unit symbol is required.";
      } else if (row.symbol.trim().length > 10) {
        next[`${row.key}-symbol`] = "Unit symbol is too long.";
      }
      const base = baseOf(row.kind);
      const factor = Number(row.factor);
      if (base && (!row.factor.trim() || Number.isNaN(factor) || factor <= 0)) {
        next[`${row.key}-factor`] = `Say how many ${base} are in one ${row.name.trim() || "unit"}.`;
      }
    });
    setErrors(next);
    if (Object.keys(next).length > 0) {
      return;
    }

    setSaving(true);
    saveUnits(
      rows.map((row) => ({
        id: row.id,
        name: row.name.trim(),
        symbol: row.symbol.trim(),
        kind: row.kind,
        factor: baseOf(row.kind) ? Number(row.factor) : null,
        isActive: row.isActive,
        isDefault: row.isDefault,
      })),
    )
      .then((records) => {
        setRows(records.map(fromRecord));
        toast.success("Units saved.");
        setSaving(false);
      })
      .catch((error) => {
        toast.error(readApiError(error));
        setSaving(false);
      });
  }

  if (!ready) {
    return <ScreenLoader label="Loading units" />;
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
    >
      <div className="list-tools">
        <p className="calc-line">Units that stock is sold, bought, counted and measured in. Every SKU picks its units from this list.</p>
        {locationAccess.all ? (
          <Button variant="primary" type="submit" loading={saving}>
            Save
          </Button>
        ) : null}
      </div>
      <section className="editor-panel">
        <div className="form setup-form">
          {errors.list ? <p className="field-error">{errors.list}</p> : null}
          {rows.map((row) => {
            const base = baseOf(row.kind);
            const locked = row.skuCount > 0;
            const kindLabel = kinds.find((item) => item.value === row.kind)?.label ?? row.kind;
            return (
              <div className="line-card" key={row.key}>
                <div className="setup-row">
                  <div className="form-row">
                    <TextField
                      label="Name"
                      placeholder="Carton"
                      value={row.name}
                      maxLength={40}
                      error={errors[`${row.key}-name`]}
                      onChange={(name) => patch(row.key, { name })}
                    />
                    <TextField
                      label="Symbol"
                      placeholder="ctn"
                      tip="The short form shown next to quantities, such as kg or ctn."
                      value={row.symbol}
                      maxLength={10}
                      error={errors[`${row.key}-symbol`]}
                      onChange={(symbol) => patch(row.key, { symbol })}
                    />
                  </div>
                  <div className="line-card-actions">
                    {!locked && rows.length > 1 ? (
                      <button type="button" className="text-btn" onClick={() => setRows(rows.filter((item) => item.key !== row.key))}>
                        Remove
                      </button>
                    ) : null}
                  </div>
                </div>
                {locked ? (
                  <p className="calc-line">
                    {kindLabel}
                    {base ? ` · 1 ${row.name.trim() || "unit"} = ${row.savedFactor} ${base}` : " · size set on each SKU"}
                    {` · used by ${skus(row.skuCount)}, so what it measures and its size cannot change.`}
                  </p>
                ) : (
                  <div className="form-row">
                    <SelectField
                      label="Measures"
                      tip="Count, weight, volume and length units convert by themselves. A pack or container holds a different number on each SKU."
                      value={row.kind}
                      options={kinds.map((item) => ({ value: item.value, label: item.label }))}
                      onChange={(kind) => patch(row.key, { kind, factor: baseOf(kind) ? row.factor : "" })}
                    />
                    {base ? (
                      <TextField
                        label={`Size in ${base}`}
                        placeholder="1000"
                        type="number"
                        tip={`How many ${base} are in one ${row.name.trim() || "unit"}.`}
                        value={row.factor}
                        error={errors[`${row.key}-factor`]}
                        onChange={(factor) => patch(row.key, { factor })}
                      />
                    ) : null}
                  </div>
                )}
                <div className="form-row align-end">
                  <CheckboxField label="Active" checked={row.isActive} onChange={(isActive) => patch(row.key, { isActive })} />
                  <CheckboxField
                    label="Default"
                    tip="New and imported SKUs are sold in this unit. Only one default is kept."
                    checked={row.isDefault}
                    onChange={() => setRows(rows.map((item) => ({ ...item, isDefault: item.key === row.key })))}
                  />
                </div>
              </div>
            );
          })}
          {locationAccess.all ? (
            <Button variant="secondary" onClick={() => setRows([...rows, emptyRow()])}>
              Add unit
            </Button>
          ) : null}
        </div>
      </section>
    </form>
  );
}
