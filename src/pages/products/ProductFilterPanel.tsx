import { useEffect, useRef, useState } from "react";
import { SelectField, TextField } from "../../components/form-items";
import type { ProductFormData } from "../../services/formDataApi";
import type { ProductFilterKey, ProductFilters } from "../../services/productApi";
import { YES_NO } from "./filters";
import { CLASSIFICATIONS } from "./model";

type ProductFilterPanelProps = {
  filters: ProductFilters;
  data: ProductFormData;
  onChange: (key: ProductFilterKey, value: string) => void;
  onClear: () => void;
};

function PriceField({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  const [draft, setDraft] = useState(value);
  const changed = useRef(onChange);
  changed.current = onChange;

  useEffect(() => {
    setDraft(value);
  }, [value]);

  useEffect(() => {
    if (draft === value) {
      return;
    }
    const timer = window.setTimeout(() => {
      const number = Number(draft);
      changed.current(draft.trim() === "" || Number.isNaN(number) || number < 0 ? "" : String(number));
    }, 500);
    return () => window.clearTimeout(timer);
  }, [draft, value]);

  return <TextField label={label} type="number" inputMode="decimal" placeholder="$0.00" value={draft} onChange={setDraft} />;
}

export function ProductFilterPanel({ filters, data, onChange, onClear }: ProductFilterPanelProps) {
  const set = (key: ProductFilterKey) => (value: string) => onChange(key, value);
  const any = (label: string) => ({ value: "", label });
  const categories = data.categories
    .map((item) => ({ value: item.id, label: item.parentName ? `${item.parentName} / ${item.name}` : item.name }))
    .sort((a, b) => a.label.localeCompare(b.label));

  return (
    <section className="filter-panel" aria-label="Product filters">
      <div className="filter-panel-head">
        <h2>Filters</h2>
        <button type="button" className="text-btn" onClick={onClear}>
          Clear all
        </button>
      </div>

      <h3 className="filter-group">Catalogue</h3>
      <div className="filter-grid">
        <SelectField label="Category" value={filters.categoryId} options={[any("All categories"), ...categories]} onChange={set("categoryId")} />
        <SelectField label="Brand" value={filters.brandId} options={[any("All brands"), ...data.brands.map((item) => ({ value: item.id, label: item.name }))]} onChange={set("brandId")} />
        <SelectField label="Supplier" value={filters.supplierId} options={[any("All suppliers"), ...data.suppliers.map((item) => ({ value: item.id, label: item.name }))]} onChange={set("supplierId")} />
        <SelectField label="Tag" value={filters.tagId} options={[any("All tags"), ...data.tags.map((item) => ({ value: item.id, label: item.name }))]} onChange={set("tagId")} />
        <SelectField label="Status" value={filters.status} options={[any("All statuses"), ...data.options.statuses]} onChange={set("status")} />
        <SelectField label="Type" value={filters.classification} options={[any("All types"), ...CLASSIFICATIONS]} onChange={set("classification")} />
        <SelectField label="Item type" value={filters.itemType} options={[any("All item types"), ...data.options.itemTypes]} onChange={set("itemType")} />
        <SelectField label="Tax class" value={filters.taxClassId} options={[any("All tax classes"), ...data.taxClasses.map((item) => ({ value: item.id, label: item.name }))]} onChange={set("taxClassId")} />
      </div>

      <h3 className="filter-group">Stock and selling</h3>
      <div className="filter-grid">
        <SelectField label="Sold at" value={filters.locationId} options={[any("All my stores"), ...data.locations.map((item) => ({ value: item.id, label: item.name }))]} onChange={set("locationId")} />
        <SelectField label="Stock" value={filters.stock} options={[any("Any stock"), ...(data.options.stockFilters ?? [])]} onChange={set("stock")} />
        <SelectField label="Tracks stock" value={filters.trackStock} options={YES_NO} onChange={set("trackStock")} />
        <SelectField label="Tracks batches" value={filters.trackBatches} options={YES_NO} onChange={set("trackBatches")} />
        <SelectField label="Sold online" value={filters.sellOnline} options={YES_NO} onChange={set("sellOnline")} />
        <SelectField label="Sold in store" value={filters.sellInStore} options={YES_NO} onChange={set("sellInStore")} />
        <SelectField label="Has an inactive SKU" value={filters.hasInactiveSku} options={YES_NO} onChange={set("hasInactiveSku")} />
        <SelectField label="Sold where" value={filters.rangeMode} options={[any("Anywhere"), ...data.options.rangeModes]} onChange={set("rangeMode")} />
      </div>

      <h3 className="filter-group">Price, dates and details</h3>
      <div className="filter-grid">
        <PriceField label="Price from" value={filters.priceFrom} onChange={set("priceFrom")} />
        <PriceField label="Price up to" value={filters.priceTo} onChange={set("priceTo")} />
        <TextField label="Added from" type="date" value={filters.createdFrom} onChange={set("createdFrom")} />
        <TextField label="Added until" type="date" value={filters.createdTo} onChange={set("createdTo")} />
        <SelectField label="Has a barcode" value={filters.hasBarcode} options={YES_NO} onChange={set("hasBarcode")} />
        <SelectField label="Has a picture" value={filters.hasPicture} options={YES_NO} onChange={set("hasPicture")} />
        <SelectField label="Age restricted" value={filters.ageRestricted} options={YES_NO} onChange={set("ageRestricted")} />
        <SelectField label="Missing detail" value={filters.missing} options={[any("Anything"), ...(data.options.missingDetails ?? [])]} onChange={set("missing")} />
      </div>
    </section>
  );
}
