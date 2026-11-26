import { Link } from "react-router-dom";
import { Button, CheckboxField, NewTag, SelectField } from "../../components/form-items";
import { isNewField } from "../../constants/newFields";
import type { ProductFormData } from "../../services/formDataApi";
import { SectionError } from "./bits";
import { sellingLocationIds, type ProductForm } from "./model";

type ProductLocationsTabProps = {
  form: ProductForm;
  errors: Record<string, string>;
  data: ProductFormData;
  onChange: (form: ProductForm) => void;
};

const RANGE_TIP =
  "All locations includes any location you add later. Only selected sells it at the ticked groups and locations. All locations except sells it everywhere but the ticked ones.";

function plural(count: number, word: string) {
  return `${count} ${count === 1 ? word : `${word}s`}`;
}

export function ProductLocationsTab({ form, errors, data, onChange }: ProductLocationsTabProps) {
  const locations = data.locations;
  const groups = data.locationGroups;
  const modes = data.options.rangeModes.length > 0 ? data.options.rangeModes : [{ value: "all", label: "All locations" }];
  const picking = form.rangeMode === "only" || form.rangeMode === "all_except";
  const selling = sellingLocationIds(form, groups, locations);
  const locationNames = new Map(locations.map((location) => [location.id, location.name]));

  function toggle(key: "locationIds" | "locationGroupIds", id: string, checked: boolean) {
    const current = form[key];
    onChange({ ...form, [key]: checked ? [...current, id] : current.filter((item) => item !== id) });
  }

  const summary =
    selling === null
      ? `Sold at all ${plural(locations.length, "location")}, including locations you add later.`
      : selling.length === 0
        ? "Not sold at any location yet."
        : `Sold at ${selling.length} of ${plural(locations.length, "location")}: ${selling.map((id) => locationNames.get(id)).join(", ")}.`;

  return (
    <div className="form">
      <p className="calc-line">
        Choose which locations sell this product. Cost and tax are the same at every location. Set different prices by store or price zone in{" "}
        <Link to="/head-office/price-books">Head office › Price books</Link>.
      </p>
      <SectionError message={errors.locationIds} />
      <SelectField
        label="Sold at"
        tip={RANGE_TIP}
        isNew={isNewField("rangeMode")}
        value={form.rangeMode}
        options={modes}
        onChange={(rangeMode) => onChange({ ...form, rangeMode })}
      />
      {picking ? (
        <>
          <p className="form-subhead">
            {form.rangeMode === "only" ? "Store groups that sell it" : "Store groups that don't sell it"}{" "}
            {isNewField("locationGroupIds") ? <NewTag /> : null}
          </p>
          {groups.length === 0 ? (
            <p className="calc-line">
              No store groups yet. Add them in <Link to="/head-office/store-groups">Head office › Store groups</Link> to pick many locations at once.
            </p>
          ) : (
            <div className="check-grid">
              {groups.map((group) => (
                <CheckboxField
                  key={group.id}
                  label={group.name}
                  tip={`${plural(group.locationIds.length, "location")}. Locations added to the group later follow it.`}
                  checked={form.locationGroupIds.includes(group.id)}
                  onChange={(checked) => toggle("locationGroupIds", group.id, checked)}
                />
              ))}
            </div>
          )}
          <p className="form-subhead">
            {form.rangeMode === "only" ? "Locations that sell it" : "Locations that don't sell it"} {isNewField("locationIds") ? <NewTag /> : null}
          </p>
          {locations.length === 0 ? (
            <p className="calc-line">Add a location in Head office › Locations first.</p>
          ) : (
            <>
              <div className="check-grid">
                {locations.map((location) => (
                  <CheckboxField
                    key={location.id}
                    label={location.name}
                    checked={form.locationIds.includes(location.id)}
                    onChange={(checked) => toggle("locationIds", location.id, checked)}
                  />
                ))}
              </div>
              <div className="chip-row">
                <Button variant="secondary" onClick={() => onChange({ ...form, locationIds: locations.map((location) => location.id) })}>
                  Tick all
                </Button>
                <Button variant="ghost" onClick={() => onChange({ ...form, locationIds: [], locationGroupIds: [] })}>
                  Clear
                </Button>
              </div>
            </>
          )}
        </>
      ) : null}
      <p className="calc-line">{summary}</p>
    </div>
  );
}
