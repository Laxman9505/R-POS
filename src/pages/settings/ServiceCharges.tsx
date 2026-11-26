import { useEffect, useState } from "react";
import { Button, CheckboxField, Field, SelectField, TextField } from "../../components/form-items";
import { ScreenLoader, useToast } from "../../components/ui";
import { readApiError } from "../../helpers/apiError";
import { listServiceCharges, saveServiceCharges, type ServiceChargeRecord } from "../../services/settingsApi";
import { getSettingsFormData, type NamedOption } from "../../services/formDataApi";
import { duplicateIndexes, lineKey, requireName } from "./model";
import { useLocationAccess } from "../../hooks/useLocationAccess";

type Row = {
  key: string;
  id?: string;
  name: string;
  percent: string;
  isActive: boolean;
  autoEnable: boolean;
  locationIds: string[];
  savedLocations: NamedOption[];
  channelId: string;
};

function emptyRow(): Row {
  return { key: lineKey(), name: "", percent: "", isActive: true, autoEnable: false, locationIds: [], savedLocations: [], channelId: "" };
}

function isBlank(row: Row) {
  return !row.name.trim() && !row.percent.trim() && row.locationIds.length === 0 && !row.channelId && !row.autoEnable;
}

function fromRecord(record: ServiceChargeRecord): Row {
  return {
    key: record.id,
    id: record.id,
    name: record.name,
    percent: String(record.percent),
    isActive: record.isActive,
    autoEnable: record.autoEnable,
    locationIds: record.locations.map((location) => location.id),
    savedLocations: record.locations,
    channelId: record.channelId || "",
  };
}

function shown(records: ServiceChargeRecord[]) {
  const next = records.map(fromRecord);
  return next.length > 0 ? next : [emptyRow()];
}

export function ServiceCharges() {
  const locationAccess = useLocationAccess();
  const toast = useToast();
  const [rows, setRows] = useState<Row[]>([]);
  const [locations, setLocations] = useState<NamedOption[]>([]);
  const [channels, setChannels] = useState<NamedOption[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [ready, setReady] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let live = true;
    Promise.all([listServiceCharges(), getSettingsFormData()])
      .then(([records, formData]) => {
        if (!live) {
          return;
        }
        setRows(shown(records));
        setLocations(formData.locations);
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
    const filled = rows.filter((row) => !isBlank(row));
    const next: Record<string, string> = {};
    const duplicates = duplicateIndexes(filled.map((row) => row.name));
    const items = filled.map((row) => ({ row, percent: Number(row.percent) }));
    items.forEach(({ row, percent }, index) => {
      const message = requireName(row.name, "Service charge name is required.", "Service charge name is too long.");
      if (message) {
        next[`${row.key}-name`] = message;
      } else if (duplicates.has(index)) {
        next[`${row.key}-name`] = "Each service charge must be unique.";
      }
      if (row.percent.trim() === "" || Number.isNaN(percent)) {
        next[`${row.key}-percent`] = "Percent is required.";
      } else if (percent < 0 || percent > 100) {
        next[`${row.key}-percent`] = "Percent must be from 0 to 100.";
      }
    });
    setErrors(next);
    if (Object.keys(next).length > 0) {
      return;
    }

    setSaving(true);
    saveServiceCharges(
      items.map(({ row, percent }) => ({
        id: row.id,
        name: row.name.trim(),
        percent: Math.round(percent * 100) / 100,
        isActive: row.isActive,
        autoEnable: row.autoEnable,
        locationIds: row.locationIds,
        channelId: row.channelId || null,
      })),
    )
      .then((records) => {
        setRows(shown(records));
        toast.success("Service charges saved.");
        setSaving(false);
      })
      .catch((error) => {
        toast.error(readApiError(error));
        setSaving(false);
      });
  }

  function toggleLocation(key: string, locationId: string) {
    setRows(
      rows.map((item) => {
        if (item.key !== key) {
          return item;
        }
        const locationIds = item.locationIds.includes(locationId) ? item.locationIds.filter((id) => id !== locationId) : [...item.locationIds, locationId];
        return { ...item, locationIds };
      }),
    );
  }

  if (!ready) {
    return <ScreenLoader label="Loading service charges" />;
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
    >
      <div className="list-tools">
        <p className="calc-line">A percent added to a sale. The list can be empty.</p>
        {locationAccess.all ? (
          <Button variant="primary" type="submit" loading={saving}>
            Save
          </Button>
        ) : null}
      </div>
      <section className="editor-panel">
        <div className="form setup-form">
          {rows.map((row) => {
            const choices = [...locations, ...row.savedLocations.filter((saved) => !locations.some((location) => location.id === saved.id))];
            return (
              <div className="line-card" key={row.key}>
                <div className="setup-row">
                  <div className="form-row align-end">
                    <TextField
                      label="Name"
                      placeholder="Service charge"
                      value={row.name}
                      maxLength={200}
                      error={errors[`${row.key}-name`]}
                      onChange={(name) => setRows(rows.map((item) => (item.key === row.key ? { ...item, name } : item)))}
                    />
                    <TextField
                      label="Percent"
                      placeholder="0"
                      type="number"
                      tip="A percent from 0 to 100. This is not a fixed amount."
                      value={row.percent}
                      error={errors[`${row.key}-percent`]}
                      onChange={(percent) => setRows(rows.map((item) => (item.key === row.key ? { ...item, percent } : item)))}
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
                <div className="form-row align-end">
                  <Field label="Locations" tip="Leave every box clear to use this charge at all locations.">
                    {choices.length === 0 ? (
                      <p className="calc-line">Add a location first.</p>
                    ) : (
                      <div className="check-row">
                        {choices.map((location) => (
                          <CheckboxField
                            key={location.id}
                            label={location.name}
                            checked={row.locationIds.includes(location.id)}
                            onChange={() => toggleLocation(row.key, location.id)}
                          />
                        ))}
                      </div>
                    )}
                  </Field>
                  <SelectField
                    label="Channel"
                    value={row.channelId}
                    options={[{ value: "", label: "Every channel" }, ...channels.map((item) => ({ value: item.id, label: item.name }))]}
                    onChange={(channelId) => setRows(rows.map((item) => (item.key === row.key ? { ...item, channelId } : item)))}
                  />
                </div>
                <div className="form-row align-end">
                  <CheckboxField
                    label="Active"
                    checked={row.isActive}
                    onChange={(isActive) => setRows(rows.map((item) => (item.key === row.key ? { ...item, isActive } : item)))}
                  />
                  <CheckboxField
                    label="Add automatically"
                    tip="Add this charge on a sale without staff choosing it."
                    checked={row.autoEnable}
                    onChange={(autoEnable) => setRows(rows.map((item) => (item.key === row.key ? { ...item, autoEnable } : item)))}
                  />
                </div>
              </div>
            );
          })}
          {locationAccess.all ? (
            <Button variant="secondary" onClick={() => setRows([...rows, emptyRow()])}>
              Add service charge
            </Button>
          ) : null}
        </div>
      </section>
    </form>
  );
}
