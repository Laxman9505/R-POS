import { SelectField } from "../form-items";
import type { StockAreaOption } from "../../services/formDataApi";

export const UNASSIGNED = "Unassigned";

export function hasAreas(areas: StockAreaOption[], locationId: string) {
  return areas.some((area) => area.locationId === locationId);
}

export function areaChoices(areas: StockAreaOption[], locationId: string, within?: AreaScope) {
  const active = areas.filter((area) => area.locationId === locationId && area.isActive);
  const unassigned = { value: "", label: UNASSIGNED };
  if (!within || within.areaScope === "all") {
    return [unassigned, ...active.map((area) => ({ value: area.id, label: area.path }))];
  }
  if (within.areaScope === "unassigned") {
    return [unassigned];
  }
  const local = areas.filter((area) => area.locationId === locationId);
  const start = local.findIndex((area) => area.id === within.areaId);
  if (start < 0) {
    return [];
  }
  const inside = [local[start]];
  for (let index = start + 1; index < local.length && local[index].depth > local[start].depth; index += 1) {
    inside.push(local[index]);
  }
  return inside.filter((area) => area.isActive).map((area) => ({ value: area.id, label: area.path }));
}

export type AreaScope = { areaScope: string; areaId: string | null };

type AreaSelectProps = {
  areas: StockAreaOption[];
  locationId: string;
  label: string;
  value: string;
  error?: string;
  within?: AreaScope;
  onChange: (value: string) => void;
};

export function AreaSelect({ areas, locationId, label, value, error, within, onChange }: AreaSelectProps) {
  if (!hasAreas(areas, locationId)) {
    return null;
  }
  return <SelectField label={label} value={value} error={error} options={areaChoices(areas, locationId, within)} onChange={onChange} />;
}
