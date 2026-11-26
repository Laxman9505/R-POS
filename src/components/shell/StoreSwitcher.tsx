import { SelectField } from "../form-items";
import type { AccountLocation } from "../../services/accountApi";

export const ALL_MY_STORES = "";

type StoreSwitcherProps = {
  locations: AccountLocation[];
  value: string;
  onChange: (locationId: string) => void;
};

export function StoreSwitcher({ locations, value, onChange }: StoreSwitcherProps) {
  if (locations.length < 2) {
    return null;
  }

  return (
    <div className="side-store">
      <SelectField
        label="Working at"
        tip="Lists and new documents start at this store. Choose All my stores to see everything."
        value={value}
        options={[{ value: ALL_MY_STORES, label: "All my stores" }, ...locations.map((location) => ({ value: location.id, label: location.name }))]}
        onChange={onChange}
      />
    </div>
  );
}
