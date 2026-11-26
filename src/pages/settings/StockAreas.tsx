import { useEffect, useState } from "react";
import { Button, CheckboxField, SelectField, TextField } from "../../components/form-items";
import { PageLoader, ScreenLoader, useToast } from "../../components/ui";
import { readApiError } from "../../helpers/apiError";
import { getSettingsFormData, primaryLocationId, type SettingsFormData } from "../../services/formDataApi";
import { listStockAreas, saveStockAreas, type StockAreaRecord } from "../../services/settingsApi";
import { duplicateIndexes, lineKey } from "./model";

const TOP_LEVEL = "";

type Row = {
  key: string;
  id?: string;
  parentKey: string;
  name: string;
  code: string;
  type: string;
  address: string;
  isActive: boolean;
};

function fromRecord(record: StockAreaRecord): Row {
  return {
    key: record.id,
    id: record.id,
    parentKey: record.parentId || TOP_LEVEL,
    name: record.name,
    code: record.code,
    type: record.type,
    address: record.address || "",
    isActive: record.isActive,
  };
}

function descendants(rows: Row[], key: string) {
  const found = new Set<string>([key]);
  let grew = true;
  while (grew) {
    grew = false;
    for (const row of rows) {
      if (row.parentKey && found.has(row.parentKey) && !found.has(row.key)) {
        found.add(row.key);
        grew = true;
      }
    }
  }
  return found;
}

function path(rows: Row[], row: Row) {
  const names: string[] = [];
  const seen = new Set<string>();
  let current: Row | undefined = row;
  while (current && !seen.has(current.key)) {
    seen.add(current.key);
    names.unshift(current.name.trim() || "New area");
    current = rows.find((item) => item.key === current?.parentKey);
  }
  return names.join(" / ");
}

export function StockAreas() {
  const toast = useToast();
  const [data, setData] = useState<SettingsFormData | null>(null);
  const [locationId, setLocationId] = useState("");
  const [rows, setRows] = useState<Row[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let live = true;
    getSettingsFormData()
      .then((formData) => {
        if (live) {
          setData(formData);
          setLocationId(primaryLocationId(formData.stockLocations));
        }
      })
      .catch((error) => {
        if (live) {
          toast.error(readApiError(error));
          setLoading(false);
        }
      });
    return () => {
      live = false;
    };
  }, [toast]);

  useEffect(() => {
    if (!locationId) {
      return;
    }
    let live = true;
    setLoading(true);
    listStockAreas(locationId)
      .then((records) => {
        if (live) {
          setRows(records.map(fromRecord));
          setErrors({});
        }
      })
      .catch((error) => {
        if (live) {
          toast.error(readApiError(error));
        }
      })
      .finally(() => {
        if (live) {
          setLoading(false);
        }
      });
    return () => {
      live = false;
    };
  }, [locationId, toast]);

  function patch(key: string, values: Partial<Row>) {
    setRows((current) => current.map((row) => (row.key === key ? { ...row, ...values } : row)));
  }

  function addArea(parent: Row | null) {
    const row: Row = {
      key: lineKey(),
      parentKey: parent ? parent.key : TOP_LEVEL,
      name: "",
      code: "",
      type: parent ? data?.sectionTypes[0]?.value || "section" : data?.areaTypes[0]?.value || "shop_floor",
      address: "",
      isActive: true,
    };
    if (!parent) {
      setRows([...rows, row]);
      return;
    }
    const subtree = descendants(rows, parent.key);
    const lastIndex = rows.reduce((last, item, index) => (subtree.has(item.key) ? index : last), 0);
    setRows([...rows.slice(0, lastIndex + 1), row, ...rows.slice(lastIndex + 1)]);
  }

  function chooseParent(row: Row, parentKey: string) {
    const wasTop = !row.parentKey;
    const isTop = !parentKey;
    const type = wasTop === isTop ? row.type : isTop ? data?.areaTypes[0]?.value || "shop_floor" : data?.sectionTypes[0]?.value || "section";
    patch(row.key, { parentKey, type, address: isTop ? row.address : "" });
  }

  function remove(row: Row) {
    if (rows.some((item) => item.parentKey === row.key)) {
      toast.error("Remove or move the child areas before deleting this area.");
      return;
    }
    setRows(rows.filter((item) => item.key !== row.key));
  }

  function submit() {
    const next: Record<string, string> = {};
    const codeDuplicates = duplicateIndexes(rows.map((row) => row.code));
    rows.forEach((row, index) => {
      if (!row.name.trim() || !row.code.trim()) {
        next[`${row.key}-name`] = "Enter a name and code.";
      } else if (row.name.trim().length > 100) {
        next[`${row.key}-name`] = "Area name is too long.";
      }
      if (row.code.trim().length > 30) {
        next[`${row.key}-code`] = "Area code is too long.";
      } else if (codeDuplicates.has(index)) {
        next[`${row.key}-code`] = "Use a unique code within this store.";
      }
    });
    setErrors(next);
    if (Object.keys(next).length > 0) {
      return;
    }
    setSaving(true);
    saveStockAreas(
      locationId,
      rows.map((row) => ({
        id: row.id,
        key: row.key,
        parentKey: row.parentKey || null,
        name: row.name.trim(),
        code: row.code.trim(),
        type: row.type,
        address: row.parentKey ? null : row.address.trim() || null,
        isActive: row.isActive,
      })),
    )
      .then((records) => {
        setRows(records.map(fromRecord));
        toast.success("Stock areas saved.");
      })
      .catch((error) => toast.error(readApiError(error)))
      .finally(() => setSaving(false));
  }

  if (!data) {
    return <ScreenLoader label="Loading stock areas" />;
  }

  const location = data.stockLocations.find((entry) => entry.id === locationId);

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
    >
      <div className="list-tools">
        <p className="calc-line">
          Organise stock inside your store, behind it or at a separate warehouse: a shop floor or warehouse at the top, then its sections, aisles, bays and shelves or bins. Each
          area belongs to one store.
        </p>
        <Button variant="primary" type="submit" loading={saving}>
          Save
        </Button>
      </div>
      <section className="editor-panel">
        <div className="form setup-form">
          <div className="form-row">
            <SelectField label="Store or warehouse" value={locationId} options={data.stockLocations.map((entry) => ({ value: entry.id, label: entry.name }))} onChange={setLocationId} />
          </div>
          <p className="calc-line">
            {location?.name} · {rows.length} configured {rows.length === 1 ? "area" : "areas"}. Changing the store discards unsaved changes.
          </p>
          {loading ? (
            <PageLoader label="Loading stock areas" />
          ) : (
            <>
              {rows.length === 0 ? <p className="calc-line">No areas yet. Add a shop floor or warehouse first, then its sections.</p> : null}
              {rows.map((row) => {
                const blocked = descendants(rows, row.key);
                const parentOptions = [
                  { value: TOP_LEVEL, label: "None · top-level area" },
                  ...rows.filter((item) => !blocked.has(item.key)).map((item) => ({ value: item.key, label: path(rows, item) })),
                ];
                return (
                  <div className="line-card" key={row.key}>
                    <div className="line-card-head">
                      <p className="form-subhead">{path(rows, row)}</p>
                      <div className="line-card-actions">
                        <button type="button" className="text-btn" onClick={() => addArea(row)}>
                          Add child
                        </button>
                        <button type="button" className="text-btn" onClick={() => remove(row)}>
                          Remove
                        </button>
                      </div>
                    </div>
                    <div className="form-row">
                      <TextField
                        label="Area name"
                        placeholder={row.parentKey ? "Aisle 3" : "Shop floor"}
                        value={row.name}
                        maxLength={100}
                        error={errors[`${row.key}-name`]}
                        onChange={(name) => patch(row.key, { name })}
                      />
                      <TextField
                        label="Area code"
                        placeholder={row.parentKey ? "A3" : "SF"}
                        tip="Short code printed on shelf labels and count sheets. Unique within this store."
                        value={row.code}
                        maxLength={30}
                        error={errors[`${row.key}-code`]}
                        onChange={(code) => patch(row.key, { code })}
                      />
                    </div>
                    <div className="form-row">
                      <SelectField label="Type" value={row.type} options={row.parentKey ? data.sectionTypes : data.areaTypes} onChange={(type) => patch(row.key, { type })} />
                      <SelectField label="Parent area" value={row.parentKey} options={parentOptions} onChange={(parentKey) => chooseParent(row, parentKey)} />
                    </div>
                    <div className="form-row align-end">
                      {row.parentKey ? null : (
                        <TextField
                          label="Address / description"
                          placeholder="Same address as store, or warehouse address"
                          value={row.address}
                          maxLength={300}
                          onChange={(address) => patch(row.key, { address })}
                        />
                      )}
                      <CheckboxField label="Active" checked={row.isActive} onChange={(isActive) => patch(row.key, { isActive })} />
                    </div>
                  </div>
                );
              })}
              <Button variant="secondary" onClick={() => addArea(null)}>
                Add warehouse / shop floor
              </Button>
            </>
          )}
        </div>
      </section>
    </form>
  );
}
