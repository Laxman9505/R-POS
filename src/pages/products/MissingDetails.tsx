import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { CatalogueBar } from "../../components/catalogue/CatalogueBar";
import { ListToolbar } from "../../components/catalogue/ListToolbar";
import { Pagination } from "../../components/catalogue/Pagination";
import { Button, SelectField } from "../../components/form-items";
import { PageLoader, TableLoader, useToast } from "../../components/ui";
import { readApiError } from "../../helpers/apiError";
import { usePagedList } from "../../hooks/usePagedList";
import { usePermissions } from "../../hooks/usePermissions";
import { emptyProductFormData, getProductFormData, type ProductFormData } from "../../services/formDataApi";
import type { ListFilter } from "../../services/listApi";
import { fixMissing, getMissingSummary, listMissing, missingLink, type MissingRow, type MissingRule, type MissingSummary } from "../../services/missingDetailApi";
import { FIELD_LABELS, MissingFixer, fixPlaceholder } from "./MissingFixer";
import { moneyText } from "./model";

const INLINE = ["price", "cost", "barcode"];

const GROUPS = [
  { severity: "blocking", title: "Stops a sale or loses money" },
  { severity: "improve", title: "Worth fixing" },
] as const;

function marginText(row: MissingRow) {
  if (row.sellPriceIncTax == null || !row.costExTax) {
    return "";
  }
  const exTax = row.sellPriceIncTax / (1 + (row.taxRate ?? 0));
  const margin = exTax > 0 ? ((exTax - row.costExTax) / exTax) * 100 : 0;
  return `${margin.toFixed(1)}% margin`;
}

function FixCell({ rule, row, onSaved }: { rule: MissingRule; row: MissingRow; onSaved: () => void }) {
  const toast = useToast();
  const [value, setValue] = useState("");
  const [saving, setSaving] = useState(false);

  if (rule.fix === "cost" && row.costLocked) {
    return (
      <span className="fix-note">
        Cost comes from deliveries.{" "}
        <Link to={missingLink({ fix: "editor", editorTab: "cost" }, row)}>Add a supplier price</Link>
      </span>
    );
  }

  if (!INLINE.includes(rule.fix) || !row.variantId) {
    return (
      <Link className="btn btn-secondary fix-open" to={missingLink(rule, row)}>
        {rule.fix === "stock" ? "Add stock" : "Open"}
      </Link>
    );
  }

  async function save(event: FormEvent) {
    event.preventDefault();
    if (!value.trim() || !row.variantId) {
      return;
    }
    setSaving(true);
    try {
      const result = await fixMissing({ productId: row.productId, variantId: row.variantId, code: rule.code, value: value.trim() });
      toast.success(result.message);
      onSaved();
    } catch (error) {
      toast.error(readApiError(error));
      setSaving(false);
    }
  }

  return (
    <form className="fix-cell" onSubmit={save}>
      <input
        aria-label={`${FIELD_LABELS[rule.fix]} for ${row.productName}`}
        inputMode={rule.fix === "barcode" ? "numeric" : "decimal"}
        placeholder={fixPlaceholder(rule.fix)}
        value={value}
        onChange={(event) => setValue(event.target.value)}
      />
      <Button type="submit" variant="secondary" loading={saving} disabled={!value.trim()}>
        Save
      </Button>
    </form>
  );
}

export default function MissingDetails() {
  const toast = useToast();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const canManage = usePermissions().canAny(["product.manage"]);
  const [data, setData] = useState<ProductFormData>(emptyProductFormData);
  const [summary, setSummary] = useState<MissingSummary | null>(null);
  const [summaryKey, setSummaryKey] = useState(0);
  const [locationId, setLocationId] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [brandId, setBrandId] = useState("");
  const [fixing, setFixing] = useState(false);

  useEffect(() => {
    let live = true;
    getProductFormData()
      .then((result) => live && setData(result))
      .catch((error) => live && toast.error(readApiError(error)));
    return () => {
      live = false;
    };
  }, [toast]);

  useEffect(() => {
    let live = true;
    getMissingSummary(locationId || undefined)
      .then((result) => live && setSummary(result))
      .catch((error) => live && toast.error(readApiError(error)));
    return () => {
      live = false;
    };
  }, [toast, locationId, summaryKey]);

  const rules = summary?.rules ?? [];
  const wanted = params.get("code");
  const rule = rules.find((item) => item.code === wanted) ?? rules.find((item) => item.count > 0) ?? rules[0];
  const code = rule?.code ?? "";

  const load = useCallback(
    (filter: ListFilter) =>
      code
        ? listMissing({ ...filter, code, categoryId, brandId, locationId })
        : Promise.resolve({ page: 1, pageSize: filter.pageSize, total: 0, data: [] as MissingRow[] }),
    [code, categoryId, brandId, locationId],
  );
  const list = usePagedList(load, 25);
  const { setPage, reload } = list;

  const fixerFilter = useMemo(() => ({ categoryId, brandId, locationId, searchKeywords: list.search.trim() }), [categoryId, brandId, locationId, list.search]);

  function choose(next: string) {
    setParams((current) => {
      const updated = new URLSearchParams(current);
      updated.set("code", next);
      return updated;
    }, { replace: true });
    setPage(1);
  }

  const refresh = useCallback(() => {
    reload();
    setSummaryKey((value) => value + 1);
  }, [reload]);

  if (!summary) {
    return (
      <>
        <CatalogueBar tab="missing" />
        <PageLoader />
      </>
    );
  }

  const columns = rule?.level === "product" ? 4 : 6;

  return (
    <>
      <CatalogueBar tab="missing" />
      <div className="missing-head">
        <p>
          {summary.productCount > 0 ? (
            <>
              <strong>{summary.productCount.toLocaleString()}</strong> {summary.productCount === 1 ? "product needs" : "products need"} attention. Fix what stops a sale first.
            </>
          ) : (
            "Every product has what it needs."
          )}
        </p>
        <label className="list-sort">
          <span>Stock at</span>
          <select value={locationId} onChange={(event) => { setLocationId(event.target.value); setPage(1); }}>
            <option value="">All my stores</option>
            {data.locations.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
        </label>
      </div>

      {GROUPS.map((group) => {
        const cards = rules.filter((item) => item.severity === group.severity);
        if (cards.length === 0) {
          return null;
        }
        return (
          <section key={group.severity} className="missing-group">
            <h2>{group.title}</h2>
            <div className="missing-cards">
              {cards.map((item) => (
                <button
                  key={item.code}
                  type="button"
                  className={[
                    "missing-card",
                    item.code === code ? "is-active" : "",
                    item.count === 0 ? "is-clear" : "",
                    group.severity === "blocking" && item.count > 0 ? "is-blocking" : "",
                  ].filter(Boolean).join(" ")}
                  aria-pressed={item.code === code}
                  onClick={() => choose(item.code)}
                >
                  <span className="missing-count">{item.count === 0 ? "✓" : item.count.toLocaleString()}</span>
                  <span className="missing-label">{item.label}</span>
                  <span className="missing-reason">{item.count === 0 ? "Nothing to fix." : item.reason}</span>
                </button>
              ))}
            </div>
          </section>
        );
      })}

      {rule ? (
        <section className="missing-list">
          <div className="missing-list-head">
            <div>
              <h2>{rule.label}</h2>
              <p>
                {rule.reason} {rule.level === "product" ? "Listed by product." : "Listed by SKU."}
              </p>
            </div>
            <div className="heading-actions">
              <Button variant="secondary" disabled={rule.count === 0} onClick={() => navigate(`/products?missing=${rule.code}`)}>
                Show in product list
              </Button>
              {canManage && INLINE.includes(rule.fix) && rule.count > 0 ? (
                <Button variant="primary" onClick={() => setFixing(true)}>
                  Fix one at a time
                </Button>
              ) : null}
            </div>
          </div>
          <ListToolbar value={list.search} placeholder="Search by name or SKU" onChange={list.setSearch} />
          <div className="filter-row">
            <SelectField
              label="Category"
              value={categoryId}
              options={[
                { value: "", label: "All categories" },
                ...data.categories.map((item) => ({ value: item.id, label: item.parentName ? `${item.parentName} / ${item.name}` : item.name })),
              ]}
              onChange={(value) => { setCategoryId(value); setPage(1); }}
            />
            <SelectField
              label="Brand"
              value={brandId}
              options={[{ value: "", label: "All brands" }, ...data.brands.map((item) => ({ value: item.id, label: item.name }))]}
              onChange={(value) => { setBrandId(value); setPage(1); }}
            />
          </div>
          <div className="list-sheet">
            <div className={list.loading ? "table-wrap is-loading" : "table-wrap"}>
              <TableLoader loading={list.loading} />
              <table className="record-table missing-table">
                <thead>
                  <tr>
                    <th>Product</th>
                    <th className="col-category">Category</th>
                    {rule.level === "sku" ? <th>Now</th> : null}
                    {rule.level === "sku" ? <th className="col-stock">On hand</th> : null}
                    <th>{rule.code === "industry_details" ? "Missing" : rule.code === "bad_barcode" ? "Problem" : rule.level === "product" ? "SKUs" : ""}</th>
                    <th className="col-fix">{canManage ? "Fix" : ""}</th>
                  </tr>
                </thead>
                <tbody>
                  {list.result.data.length === 0 ? (
                    <tr>
                      <td className="empty-cell" colSpan={columns}>
                        {list.search || categoryId || brandId ? "Nothing matches these filters." : "Nothing to fix here."}
                      </td>
                    </tr>
                  ) : (
                    list.result.data.map((row) => (
                      <tr key={`${row.productId}-${row.variantId ?? ""}`}>
                        <td>
                          <Link className="product-cell" to={missingLink({ fix: "editor", editorTab: rule.editorTab }, row)}>
                            <span className="cell-strong">{row.productName}</span>
                            <span className="cell-sub">{[row.sku, row.brandName].filter(Boolean).join(" · ") || `${row.skuCount} ${row.skuCount === 1 ? "SKU" : "SKUs"}`}</span>
                          </Link>
                        </td>
                        <td className="col-category">{row.categoryName}</td>
                        {rule.level === "sku" ? (
                          <td>
                            <span className="cell-strong">{moneyText(row.sellPriceIncTax)}</span>
                            <span className="cell-sub">
                              {row.costExTax ? `Cost ${moneyText(row.costExTax)}` : "No cost"}
                              {rule.code === "below_cost" ? ` · ${marginText(row)}` : ""}
                            </span>
                          </td>
                        ) : null}
                        {rule.level === "sku" ? <td className="col-stock">{row.onHand != null ? Number(row.onHand.toFixed(3)).toLocaleString() : "—"}</td> : null}
                        <td className="missing-detail">{row.detail || (rule.level === "product" ? `${row.skuCount}` : "")}</td>
                        <td className="col-fix">{canManage ? <FixCell rule={rule} row={row} onSaved={refresh} /> : null}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
            <Pagination list={list} label={rule.level === "product" ? "products" : "SKUs"} />
          </div>
          {canManage && INLINE.includes(rule.fix) ? (
            <MissingFixer
              open={fixing}
              rule={rule}
              filter={fixerFilter}
              onClose={() => setFixing(false)}
              onFixed={refresh}
            />
          ) : null}
        </section>
      ) : null}
    </>
  );
}
