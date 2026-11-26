import { SelectField, TextField } from "../form-items";
import { readWorkingLocation } from "../../helpers/workingLocation";
import type { DocumentFilters } from "../../services/listApi";

type NamedOption = { id: string; name: string };

type DocumentFilterRowProps = {
  value: DocumentFilters;
  statuses: { value: string; label: string }[];
  dateLabel: string;
  locations: NamedOption[];
  suppliers?: NamedOption[];
  onChange: (value: DocumentFilters) => void;
};

export const NO_FILTERS: DocumentFilters = { status: "", supplierId: "", locationId: "", dateFrom: "", dateTo: "" };

export function startingFilters(): DocumentFilters {
  return { ...NO_FILTERS, locationId: readWorkingLocation() };
}

export function hasFilters(value: DocumentFilters) {
  return Object.values(value).some(Boolean);
}

export function readyFilters(value: DocumentFilters) {
  return value.dateFrom && value.dateTo && value.dateTo < value.dateFrom ? { ...value, dateTo: "" } : value;
}

export function DocumentFilterRow({ value, statuses, dateLabel, locations, suppliers, onChange }: DocumentFilterRowProps) {
  const set = (key: keyof DocumentFilters, next: string) => onChange({ ...value, [key]: next });
  const badRange = value.dateFrom && value.dateTo && value.dateTo < value.dateFrom;
  return (
    <div className={suppliers ? "filter-row filter-row-wide" : "filter-row"}>
      <SelectField label="Show" value={value.status} options={statuses} onChange={(next) => set("status", next)} />
      {suppliers ? (
        <SelectField
          label="Supplier"
          value={value.supplierId}
          options={[{ value: "", label: "All suppliers" }, ...suppliers.map((supplier) => ({ value: supplier.id, label: supplier.name }))]}
          onChange={(next) => set("supplierId", next)}
        />
      ) : null}
      <SelectField
        label="Location"
        value={value.locationId}
        options={[{ value: "", label: "All locations" }, ...locations.map((location) => ({ value: location.id, label: location.name }))]}
        onChange={(next) => set("locationId", next)}
      />
      <TextField label={`${dateLabel} from`} type="date" value={value.dateFrom} onChange={(next) => set("dateFrom", next)} />
      <TextField
        label={`${dateLabel} to`}
        type="date"
        value={value.dateTo}
        error={badRange ? "The end date is before the start date." : undefined}
        onChange={(next) => set("dateTo", next)}
      />
    </div>
  );
}
