import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Pagination } from "../../components/catalogue/Pagination";
import { Button, CellInput, CellSelect, CheckboxField, SelectField, TextField } from "../../components/form-items";
import { TableLoader, useToast } from "../../components/ui";
import { readApiError } from "../../helpers/apiError";
import { usePagedList } from "../../hooks/usePagedList";
import { getReplenishmentFormData, primaryLocationId, type ReplenishmentFormData } from "../../services/formDataApi";
import type { ListFilter } from "../../services/listApi";
import { listStockLevels, saveStockLevels, type StockLevel } from "../../services/replenishmentApi";
import { stopEnterSubmit } from "../products/bits";
import { quantityText, stockLevelDraft, stockLevelProblem, stockLevelSave, type StockLevelDraft, type StockLevelDrafts } from "./model";

const PAGE_SIZE = 50;

const NO_FILL = { method: "min_max", first: "", second: "" };

export function StockLevelList() {
  const toast = useToast();
  const [params] = useSearchParams();
  const [data, setData] = useState<ReplenishmentFormData | null>(null);
  const [locationId, setLocationId] = useState(params.get("locationId") || "");
  const [categoryId, setCategoryId] = useState("");
  const [brandId, setBrandId] = useState("");
  const [onlySet, setOnlySet] = useState(false);
  const [drafts, setDrafts] = useState<StockLevelDrafts>({});
  const [skus, setSkus] = useState<Record<string, string>>({});
  const [fill, setFill] = useState(NO_FILL);
  const [saving, setSaving] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const changed = Object.keys(drafts).length;
  const canEdit = Boolean(data?.canEditLevels);

  useEffect(() => {
    getReplenishmentFormData()
      .then((lookups) => {
        setData(lookups);
        setLocationId((current) => current || primaryLocationId(lookups.locations));
      })
      .catch((error) => toast.error(readApiError(error)));
  }, [toast]);

  const load = useCallback(
    (filter: ListFilter) => (locationId ? listStockLevels({ ...filter, locationId, categoryId, brandId, onlySet }) : Promise.resolve({ page: 1, pageSize: PAGE_SIZE, total: 0, data: [] })),
    [locationId, categoryId, brandId, onlySet, reloadKey],
  );
  const list = usePagedList(load, PAGE_SIZE);

  function narrow(apply: () => void) {
    apply();
    list.setPage(1);
  }

  function chooseStore(value: string) {
    if (changed > 0) {
      toast.error("Save or discard your changes before choosing another store.");
      return;
    }
    narrow(() => setLocationId(value));
  }

  function draftOf(row: StockLevel) {
    return drafts[row.variantId] ?? stockLevelDraft(row);
  }

  function edit(row: StockLevel, next: Partial<StockLevelDraft>) {
    setDrafts((current) => ({ ...current, [row.variantId]: { ...(current[row.variantId] ?? stockLevelDraft(row)), ...next } }));
    setSkus((current) => ({ ...current, [row.variantId]: row.sku }));
  }

  function undo(variantId: string) {
    setDrafts((current) => {
      const next = { ...current };
      delete next[variantId];
      return next;
    });
  }

  function fillPage() {
    if (!fill.first.trim() || Number(fill.first) < 0 || (fill.second.trim() && Number(fill.second) < 0)) {
      toast.error(fill.method === "reorder" ? "Enter a reorder point to fill." : "Enter a minimum to fill.");
      return;
    }
    const nextDrafts = { ...drafts };
    const nextSkus = { ...skus };
    list.result.data.forEach((row) => {
      const base = nextDrafts[row.variantId] ?? stockLevelDraft(row);
      nextDrafts[row.variantId] =
        fill.method === "reorder"
          ? { ...base, replenishmentMethod: "reorder", reorderPoint: fill.first, reorderQuantity: fill.second }
          : { ...base, replenishmentMethod: "min_max", minimumStock: fill.first, maximumStock: fill.second };
      nextSkus[row.variantId] = row.sku;
    });
    setDrafts(nextDrafts);
    setSkus(nextSkus);
    toast.success(`${list.result.data.length} rows filled. Check them, then save.`);
  }

  async function save() {
    const problem = Object.entries(drafts)
      .map(([variantId, draft]) => stockLevelProblem(skus[variantId] || "SKU", draft))
      .find(Boolean);
    if (problem) {
      toast.error(problem);
      return;
    }
    setSaving(true);
    try {
      const result = await saveStockLevels(
        locationId,
        Object.entries(drafts).map(([variantId, draft]) => stockLevelSave(variantId, draft)),
      );
      toast.success(result.saved === 1 ? "1 stock level saved." : `${result.saved} stock levels saved.`);
      setDrafts({});
      setReloadKey((value) => value + 1);
    } catch (error) {
      toast.error(readApiError(error));
    } finally {
      setSaving(false);
    }
  }

  function renderRow(row: StockLevel) {
    const draft = draftOf(row);
    const edited = row.variantId in drafts;
    const reorder = draft.replenishmentMethod === "reorder";
    const cell = (label: string, key: keyof StockLevelDraft, disabled = false) => (
      <td>
        <CellInput label={`${label} for ${row.sku}`} value={draft[key]} placeholder="—" disabled={!canEdit || disabled} onChange={(value) => edit(row, { [key]: value })} />
      </td>
    );
    return (
      <tr key={row.variantId}>
        <td className={edited ? "matrix-cell is-edited" : row.isSet ? "matrix-cell is-own" : "matrix-cell"}>
          <span className="cell-strong">{row.name}</span>
          <span className="cell-sub">{[row.sku, row.shortDescription].filter(Boolean).join(" · ")}</span>
          {edited ? (
            <span className="matrix-note">
              Changed
              <button type="button" className="text-btn" onClick={() => undo(row.variantId)}>
                Undo
              </button>
            </span>
          ) : null}
        </td>
        <td>
          {quantityText(row.onHand)} {row.sellingUnit}
        </td>
        <td>
          <CellSelect
            label={`Method for ${row.sku}`}
            value={draft.replenishmentMethod}
            options={data?.methods ?? []}
            disabled={!canEdit}
            onChange={(replenishmentMethod) => edit(row, { replenishmentMethod })}
          />
        </td>
        {reorder ? cell("Reorder point", "reorderPoint") : cell("Minimum", "minimumStock")}
        {reorder ? cell("Reorder quantity", "reorderQuantity") : cell("Maximum", "maximumStock")}
        {cell("Safety stock", "safetyStock", !reorder)}
        {cell("Presentation minimum", "presentationMinimum")}
        {cell("Shelf capacity", "shelfCapacity")}
      </tr>
    );
  }

  return (
    <div className="form price-matrix" onKeyDown={stopEnterSubmit}>
      <p className="calc-line">
        Set when each item is reordered at a store. Min and max orders when stock on hand plus stock on its way falls to the minimum, and tops it up to the maximum. Reorder point orders the
        reorder quantity when stock falls to the reorder point plus safety stock. A presentation minimum is added to either, and shelf capacity is the top-up level when no maximum is set.
      </p>
      <div className="matrix-tools">
        <SelectField label="Store" value={locationId} options={(data?.locations ?? []).map((item) => ({ value: item.id, label: item.name }))} onChange={chooseStore} />
        <SelectField
          label="Category"
          value={categoryId}
          options={[{ value: "", label: "All categories" }, ...(data?.categories ?? []).map((item) => ({ value: item.id, label: item.name }))]}
          onChange={(value) => narrow(() => setCategoryId(value))}
        />
        <SelectField
          label="Brand"
          value={brandId}
          options={[{ value: "", label: "All brands" }, ...(data?.brands ?? []).map((item) => ({ value: item.id, label: item.name }))]}
          onChange={(value) => narrow(() => setBrandId(value))}
        />
        <TextField label="Search" placeholder="Product, SKU or barcode" value={list.search} onChange={list.setSearch} />
        <div className="line-action">
          <CheckboxField label="Only items with levels" checked={onlySet} onChange={(value) => narrow(() => setOnlySet(value))} />
        </div>
      </div>
      {canEdit ? (
        <div className="matrix-tools">
          <SelectField
            label="Fill this page"
            tip="Fills the rows on this page. Check them, then save."
            value={fill.method}
            options={data?.methods ?? []}
            onChange={(method) => setFill((current) => ({ ...current, method }))}
          />
          <TextField
            label={fill.method === "reorder" ? "Reorder point" : "Minimum"}
            type="number"
            placeholder="0"
            value={fill.first}
            onChange={(first) => setFill((current) => ({ ...current, first }))}
          />
          <TextField
            label={fill.method === "reorder" ? "Reorder quantity" : "Maximum"}
            type="number"
            placeholder="Optional"
            value={fill.second}
            onChange={(second) => setFill((current) => ({ ...current, second }))}
          />
          <div className="line-action">
            <Button variant="secondary" onClick={fillPage} disabled={list.result.data.length === 0}>
              Fill {list.result.data.length} rows
            </Button>
          </div>
        </div>
      ) : null}
      <div className={list.loading ? "table-wrap is-loading" : "table-wrap"}>
        <TableLoader loading={list.loading} />
        <table className="record-table">
          <thead>
            <tr>
              <th>Item</th>
              <th>On hand</th>
              <th>Method</th>
              <th>Minimum or reorder point</th>
              <th>Maximum or reorder quantity</th>
              <th>Safety stock</th>
              <th>Presentation minimum</th>
              <th>Shelf capacity</th>
            </tr>
          </thead>
          <tbody>
            {list.result.data.length === 0 ? (
              <tr>
                <td className="empty-cell" colSpan={8}>
                  {!list.ready
                    ? "Loading stock levels."
                    : list.search || categoryId || brandId || onlySet
                      ? "No items match these filters."
                      : "No stocked items are sold at this store."}
                </td>
              </tr>
            ) : (
              list.result.data.map(renderRow)
            )}
          </tbody>
        </table>
      </div>
      <Pagination list={list} />
      <p className="matrix-legend">
        <span className="matrix-cell is-own">Levels set</span>
        <span className="matrix-cell">No levels</span>
        <span className="matrix-cell is-edited">Changed, not saved</span>
      </p>
      {canEdit ? (
        <div className="matrix-save">
          <p className="calc-line">
            <strong>
              {changed} {changed === 1 ? "item" : "items"} changed
            </strong>
            {changed > 0 ? " · kept while you change page or search" : ""}
          </p>
          <div className="line-action">
            <Button variant="ghost" onClick={() => setDrafts({})} disabled={changed === 0}>
              Discard changes
            </Button>
            <Button variant="primary" loading={saving} onClick={save} disabled={changed === 0}>
              Save stock levels
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
