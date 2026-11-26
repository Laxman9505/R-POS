import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { ActionMenu } from "../../components/catalogue/ActionMenu";
import { CatalogueBar } from "../../components/catalogue/CatalogueBar";
import { ListToolbar } from "../../components/catalogue/ListToolbar";
import { Pagination } from "../../components/catalogue/Pagination";
import { RowActions } from "../../components/catalogue/RowActions";
import { SortHeader } from "../../components/catalogue/SortHeader";
import { Button } from "../../components/form-items";
import { ConfirmDialog, TableLoader, useToast } from "../../components/ui";
import { FEATURE_MAP } from "../../constants/featureMap";
import { readApiError } from "../../helpers/apiError";
import { useFeatureAccess } from "../../hooks/useFeatureAccess";
import { useLocationAccess } from "../../hooks/useLocationAccess";
import { usePagedList } from "../../hooks/usePagedList";
import { usePermissions } from "../../hooks/usePermissions";
import { emptyProductFormData, getProductFormData, type ProductFormData } from "../../services/formDataApi";
import {
  bulkUpdateProducts,
  deleteProduct,
  listProducts,
  type ProductBulkAction,
  type ProductBulkResult,
  type ProductFilterKey,
  type ProductListFilter,
  type ProductListItem,
} from "../../services/productApi";
import { getMissingSummary } from "../../services/missingDetailApi";
import { exportProducts } from "../../services/productImportApi";
import { AddWithAiDialog } from "./AddWithAiDialog";
import { EMPTY_FILTERS, filterChips, readFilters, SORTS, writeFilters } from "./filters";
import { classificationLabel, moneyText, quickAddToFull, type QuickAddAi } from "./model";
import { BULK_ACTIONS, ProductBulkDialog, type BulkValues } from "./ProductBulkDialog";
import { ProductFilterPanel } from "./ProductFilterPanel";
import { QuickAddSheet } from "./QuickAddSheet";

function priceText(record: ProductListItem) {
  if (record.sellPriceIncTax == null) {
    return "—";
  }
  if (record.maxSellPriceIncTax != null && record.maxSellPriceIncTax !== record.sellPriceIncTax) {
    return `${moneyText(record.sellPriceIncTax)} – ${moneyText(record.maxSellPriceIncTax)}`;
  }
  return moneyText(record.sellPriceIncTax);
}

function stockText(record: ProductListItem) {
  if (!record.trackStock || record.onHand == null) {
    return <span className="cell-sub">Not tracked</span>;
  }
  const quantity = Number(record.onHand.toFixed(3)).toLocaleString();
  return <span className={record.onHand < 0 ? "stock-count is-negative" : record.onHand === 0 ? "stock-count is-empty" : "stock-count"}>{quantity}</span>;
}

export default function Products() {
  const navigate = useNavigate();
  const toast = useToast();
  const [params, setParams] = useSearchParams();
  const filters = useMemo(() => readFilters(params), [params]);
  const [data, setData] = useState<ProductFormData>(emptyProductFormData);
  const [panelOpen, setPanelOpen] = useState(false);
  const load = useCallback((filter: ProductListFilter) => listProducts({ ...filter, ...filters }), [filters]);
  const list = usePagedList(load, 25);
  const access = useFeatureAccess();
  const locationAccess = useLocationAccess();
  const permissions = usePermissions();
  const canManage = permissions.canAny(["product.manage"]) && access.can(FEATURE_MAP.products.actions.bulk);
  const [exporting, setExporting] = useState(false);
  const [removing, setRemoving] = useState<ProductListItem | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [quickOpen, setQuickOpen] = useState(false);
  const [aiOpen, setAiOpen] = useState(false);
  const [aiFill, setAiFill] = useState<QuickAddAi | null>(null);
  const [lookupsKey, setLookupsKey] = useState(0);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [allMatching, setAllMatching] = useState(false);
  const [bulkAction, setBulkAction] = useState<ProductBulkAction | null>(null);
  const [bulkBusy, setBulkBusy] = useState(false);
  const [bulkResult, setBulkResult] = useState<ProductBulkResult | null>(null);
  const [needAttention, setNeedAttention] = useState(0);

  useEffect(() => {
    let live = true;
    getMissingSummary()
      .then((result) => live && setNeedAttention(result.productCount))
      .catch(() => undefined);
    return () => {
      live = false;
    };
  }, [lookupsKey]);

  useEffect(() => {
    let live = true;
    getProductFormData()
      .then((result) => {
        if (live) {
          setData(result);
        }
      })
      .catch((error) => {
        if (live) {
          toast.error(readApiError(error));
        }
      });
    return () => {
      live = false;
    };
  }, [toast, lookupsKey]);

  const { setPage } = list;
  const filterKey = `${params.toString()}|${list.search}`;
  useEffect(() => {
    setSelected(new Set());
    setAllMatching(false);
  }, [filterKey]);

  const changeFilter = useCallback(
    (key: ProductFilterKey, value: string) => {
      setParams((current) => writeFilters(current, { ...readFilters(current), [key]: value }), { replace: true });
      setPage(1);
    },
    [setParams, setPage],
  );

  function clearFilters() {
    setParams((current) => writeFilters(current, EMPTY_FILTERS), { replace: true });
    setPage(1);
  }

  async function download() {
    setExporting(true);
    try {
      await exportProducts({ page: 1, pageSize: list.pageSize, searchKeywords: list.search.trim(), sort: list.sort, ...filters });
      toast.success("Products exported.");
    } catch (error) {
      toast.error(readApiError(error));
    } finally {
      setExporting(false);
    }
  }

  async function remove() {
    if (!removing) {
      return;
    }
    setDeleting(true);
    try {
      await deleteProduct(removing.id);
      toast.success("Product deleted.");
      setRemoving(null);
      if (list.result.data.length === 1 && list.page > 1) {
        list.setPage(list.page - 1);
      } else {
        list.reload();
      }
    } catch (error) {
      toast.error(readApiError(error));
    } finally {
      setDeleting(false);
    }
  }

  const rows = list.result.data;
  const pageIds = rows.map((row) => row.id);
  const pageSelected = pageIds.length > 0 && pageIds.every((id) => selected.has(id));
  const selectionCount = allMatching ? list.result.total : selected.size;

  function togglePage() {
    setAllMatching(false);
    setSelected((current) => {
      const next = new Set(current);
      pageIds.forEach((id) => (pageSelected ? next.delete(id) : next.add(id)));
      return next;
    });
  }

  function toggleRow(id: string) {
    setAllMatching(false);
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }

  function clearSelection() {
    setSelected(new Set());
    setAllMatching(false);
  }

  async function runBulk(values: BulkValues) {
    if (!bulkAction) {
      return;
    }
    setBulkBusy(true);
    try {
      const result = await bulkUpdateProducts({
        action: bulkAction,
        productIds: allMatching ? [] : Array.from(selected),
        allMatching,
        filter: allMatching ? { ...filters, searchKeywords: list.search.trim() } : undefined,
        ...values,
      });
      list.reload();
      if (bulkAction === "add_tag" || bulkAction === "remove_tag") {
        setLookupsKey((value) => value + 1);
      }
      if (result.failed > 0) {
        setBulkResult(result);
        setSelected(new Set(result.problems.map((problem) => problem.productId)));
        setAllMatching(false);
      } else {
        toast.success(result.message);
        setBulkAction(null);
        clearSelection();
      }
    } catch (error) {
      toast.error(readApiError(error));
    } finally {
      setBulkBusy(false);
    }
  }

  const chips = filterChips(filters, data);
  const filtered = Boolean(list.search) || chips.length > 0;
  const statusLabel = (value: string) => data.options.statuses.find((item) => item.value === value)?.label || value;
  const columns = canManage ? 9 : 8;

  return (
    <>
      <CatalogueBar tab="products" />
      <ListToolbar
        value={list.search}
        placeholder="Search by name, SKU, barcode or item code"
        onChange={list.setSearch}
        action={
          <div className="heading-actions">
            {access.can(FEATURE_MAP.products.actions.export) ? (
              <Button icon="export" variant="secondary" loading={exporting} onClick={download}>
                Export
              </Button>
            ) : null}
            {access.can(FEATURE_MAP.products.actions.import) && locationAccess.all ? (
              <Button icon="import" variant="secondary" onClick={() => navigate("/products/import")}>
                Import
              </Button>
            ) : null}
            {access.can(FEATURE_MAP.products.actions.addWithAi) && data.aiAvailable ? (
              <Button icon="ai" variant="secondary" onClick={() => setAiOpen(true)}>
                Add with AI
              </Button>
            ) : null}
            {access.can(FEATURE_MAP.products.actions.quickAdd) ? (
              <Button
                icon="quick"
                variant="secondary"
                onClick={() => {
                  setAiFill(null);
                  setQuickOpen(true);
                }}
              >
                Quick add
              </Button>
            ) : null}
            <Button icon="add" variant="primary" onClick={() => navigate("/products/new")}>
              Add product
            </Button>
          </div>
        }
      />
      <div className="list-controls">
        <label className="list-sort">
          <span>Sort by</span>
          <select value={list.sort} onChange={(event) => list.setSort(event.target.value)}>
            {SORTS.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
        </label>
        <div className="chip-row list-chips">
          {chips.map((chip) => (
            <span key={chip.key} className="chip">
              {chip.label}
              <button type="button" aria-label={`Remove ${chip.label}`} onClick={() => changeFilter(chip.key, "")}>
                ×
              </button>
            </span>
          ))}
          {chips.length > 1 ? (
            <button type="button" className="text-btn" onClick={clearFilters}>
              Clear all
            </button>
          ) : null}
        </div>
        {access.can(FEATURE_MAP.products.actions.filters) ? (
          <Button icon="filter" variant="secondary" className={panelOpen ? "list-filter is-pressed" : "list-filter"} aria-expanded={panelOpen} onClick={() => setPanelOpen((value) => !value)}>
            {panelOpen ? "Hide filters" : "Filters"}
            {chips.length > 0 ? <span className="btn-count">{chips.length}</span> : null}
          </Button>
        ) : null}
      </div>
      {needAttention > 0 && !filters.missing ? (
        <p className="calc-line list-note">
          {needAttention.toLocaleString()} {needAttention === 1 ? "product is" : "products are"} missing details. <Link to="/products/missing">Review</Link>
        </p>
      ) : null}
      {panelOpen ? <ProductFilterPanel filters={filters} data={data} onChange={changeFilter} onClear={clearFilters} /> : null}
      {canManage && selectionCount > 0 ? (
        <div className="bulk-bar" role="region" aria-label="Selected products">
          <p>
            <span>
              <strong>{selectionCount.toLocaleString()}</strong> selected
            </span>
            {!allMatching && pageSelected && list.result.total > selected.size ? (
              <button type="button" className="text-btn" onClick={() => setAllMatching(true)}>
                Select all {list.result.total.toLocaleString()} matching
              </button>
            ) : null}
            <button type="button" className="text-btn" onClick={clearSelection}>
              Clear selection
            </button>
          </p>
          <ActionMenu
            label="Bulk actions"
            items={BULK_ACTIONS.map((item) => ({ id: item.id, label: item.label, danger: item.danger, divided: item.divided }))}
            onPick={(id) => {
              setBulkResult(null);
              setBulkAction(id as ProductBulkAction);
            }}
          />
        </div>
      ) : null}
      <div className="list-sheet">
        <div className={list.loading ? "table-wrap is-loading" : "table-wrap"}>
          <TableLoader loading={list.loading} />
          <table className="record-table product-table">
            <thead>
              <tr>
                {canManage ? (
                  <th className="select-cell">
                    <input type="checkbox" aria-label="Select every product on this page" checked={pageSelected || allMatching} onChange={togglePage} />
                  </th>
                ) : null}
                <SortHeader label="Product" asc="name" desc="name_desc" sort={list.sort} isDefault onSort={list.setSort} />
                <th className="col-category">Category</th>
                <th className="col-brand">Brand</th>
                <th className="col-type">Type</th>
                <th className="col-price">Price</th>
                <th className="col-stock">On hand</th>
                <th className="col-status">Status</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr>
                  <td className="empty-cell" colSpan={columns}>
                    {filtered ? "No products match these filters." : "No products yet."}
                  </td>
                </tr>
              ) : (
                rows.map((record) => {
                  const checked = allMatching || selected.has(record.id);
                  return (
                    <tr key={record.id} className={checked ? "is-selected" : undefined}>
                      {canManage ? (
                        <td className="select-cell">
                          <input type="checkbox" aria-label={`Select ${record.name}`} checked={checked} onChange={() => toggleRow(record.id)} />
                        </td>
                      ) : null}
                      <td className="col-product">
                        <button type="button" className="product-cell" onClick={() => navigate(`/products/${record.id}`)}>
                          <span className="cell-strong">{record.name}</span>
                          <span className="cell-sub">
                            {[record.styleCode, `${record.variantCount} ${record.variantCount === 1 ? "SKU" : "SKUs"}`].filter(Boolean).join(" · ")}
                          </span>
                        </button>
                      </td>
                      <td className="col-category" data-label="Category">{record.categoryName}</td>
                      <td className="col-brand" data-label="Brand">{record.brandName || "—"}</td>
                      <td className="col-type" data-label="Type">{classificationLabel(record.classification)}</td>
                      <td className="col-price" data-label="Price">
                        <span className="cell-strong">{priceText(record)}</span>
                        {record.taxName ? <span className="cell-sub">{record.taxName}</span> : null}
                      </td>
                      <td className="col-stock" data-label="On hand">{stockText(record)}</td>
                      <td className="col-status" data-label="Status">
                        <span className={record.status === "active" ? "pill" : record.status === "archived" ? "pill pill-bad" : "pill pill-warn"}>{statusLabel(record.status)}</span>
                      </td>
                      <td className="col-actions">
                        <RowActions onEdit={() => navigate(`/products/${record.id}`)} onDelete={() => setRemoving(record)} />
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
        <Pagination list={list} label="products" />
      </div>
      <ProductBulkDialog
        action={bulkAction}
        count={selectionCount}
        data={data}
        busy={bulkBusy}
        result={bulkResult}
        onConfirm={runBulk}
        onClose={() => {
          setBulkAction(null);
          setBulkResult(null);
        }}
      />
      <AddWithAiDialog
        open={aiOpen}
        data={data}
        onClose={() => setAiOpen(false)}
        onFilled={(ai) => {
          setAiOpen(false);
          setAiFill(ai);
          setQuickOpen(true);
        }}
      />
      <QuickAddSheet
        open={quickOpen}
        data={data}
        ai={aiFill}
        onClose={() => {
          setQuickOpen(false);
          setAiFill(null);
        }}
        onSaved={(_result, newBrand) => {
          list.reload();
          if (newBrand) {
            setLookupsKey((value) => value + 1);
          }
        }}
        onContinue={(form, extras) => navigate("/products/new", { state: { quickAdd: quickAddToFull(form, data, extras) } })}
      />
      <ConfirmDialog
        open={Boolean(removing)}
        title="Delete product"
        message={removing ? `Delete ${removing.name}? One SKU is removed with it. If there are several, delete those SKUs first.` : ""}
        confirmLabel="Delete"
        busy={deleting}
        onConfirm={remove}
        onClose={() => setRemoving(null)}
      />
    </>
  );
}
