import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button, CellInput, CellSelect, SelectField, TextField } from "../../components/form-items";
import { MetricCard, TableLoader, useToast } from "../../components/ui";
import { readApiError } from "../../helpers/apiError";
import { getReplenishmentFormData, primaryLocationId, type ReplenishmentFormData } from "../../services/formDataApi";
import {
  createReplenishmentOrders,
  getReplenishmentSuggestions,
  type ReplenishmentOrder,
  type ReplenishmentResult,
  type ReplenishmentSuggestion,
} from "../../services/replenishmentApi";
import { ORDERS } from "../suppliers/model";
import { initialPicks, moneyText, offerOf, orderGroups, orderLines, quantityText, STOCK_LEVELS, type ReplenishmentPicks } from "./model";

const NO_FILTER = { locationId: "", supplierId: "", categoryId: "", brandId: "" };

export function ReplenishmentList() {
  const navigate = useNavigate();
  const toast = useToast();
  const [data, setData] = useState<ReplenishmentFormData | null>(null);
  const [filter, setFilter] = useState(NO_FILTER);
  const [search, setSearch] = useState("");
  const [result, setResult] = useState<ReplenishmentResult | null>(null);
  const [picks, setPicks] = useState<ReplenishmentPicks>({});
  const [loading, setLoading] = useState(false);
  const [creating, setCreating] = useState(false);
  const [created, setCreated] = useState<ReplenishmentOrder[]>([]);
  const [reload, setReload] = useState(0);

  useEffect(() => {
    getReplenishmentFormData()
      .then((lookups) => {
        setData(lookups);
        setFilter((current) => ({ ...current, locationId: current.locationId || primaryLocationId(lookups.locations) }));
      })
      .catch((error) => toast.error(readApiError(error)));
  }, [toast]);

  useEffect(() => {
    if (!filter.locationId) {
      return;
    }
    let live = true;
    setLoading(true);
    const timer = window.setTimeout(
      () => {
        getReplenishmentSuggestions({ ...filter, searchKeywords: search.trim() })
          .then((next) => {
            if (live) {
              setResult(next);
              setPicks(initialPicks(next.lines));
            }
          })
          .catch((error) => live && toast.error(readApiError(error)))
          .finally(() => live && setLoading(false));
      },
      search ? 300 : 0,
    );
    return () => {
      live = false;
      window.clearTimeout(timer);
    };
  }, [filter, search, reload, toast]);

  const lines = useMemo(() => result?.lines ?? [], [result]);
  const groups = useMemo(() => orderGroups(lines, picks), [lines, picks]);
  const ticked = orderLines(lines, picks);
  const orderValue = groups.reduce((sum, group) => sum + group.value, 0);
  const supplierCount = groups.filter((group) => group.ticked > 0).length;
  const onDrafts = lines.filter((line) => line.draftOrderId).length;
  const filtered = Boolean(filter.supplierId || filter.categoryId || filter.brandId || search.trim());

  function change(key: keyof typeof NO_FILTER, value: string) {
    setCreated([]);
    setFilter((current) => ({ ...current, [key]: value }));
  }

  function patch(variantId: string, next: Partial<ReplenishmentPicks[string]>) {
    setPicks((current) => ({ ...current, [variantId]: { ...current[variantId], ...next } }));
  }

  function chooseSupplier(line: ReplenishmentSuggestion, supplierId: string) {
    const offer = line.offers.find((item) => item.supplierId === supplierId);
    patch(line.variantId, { supplierId, quantity: offer ? quantityText(offer.quantity) : "" });
  }

  function tickGroup(variantIds: string[], value: boolean) {
    setPicks((current) => {
      const next = { ...current };
      variantIds.forEach((id) => {
        next[id] = { ...next[id], ticked: value };
      });
      return next;
    });
  }

  async function createDrafts() {
    if (ticked.some((line) => !(line.quantity > 0))) {
      toast.error("Enter a quantity for every ticked item.");
      return;
    }
    setCreating(true);
    try {
      const orders = await createReplenishmentOrders(filter.locationId, ticked);
      setCreated(orders);
      toast.success(orders.length === 1 ? "1 draft purchase order created." : `${orders.length} draft purchase orders created.`);
      setReload((value) => value + 1);
    } catch (error) {
      toast.error(readApiError(error));
    } finally {
      setCreating(false);
    }
  }

  function renderLine(line: ReplenishmentSuggestion) {
    const pick = picks[line.variantId];
    const offer = offerOf(line, pick);
    const quantity = Number(pick?.quantity || 0);
    const incoming = [line.onOrder > 0 ? `${quantityText(line.onOrder)} on order` : "", line.inTransit > 0 ? `${quantityText(line.inTransit)} in transit` : ""].filter(Boolean);
    return (
      <tr key={line.variantId}>
        <td>
          <input
            type="checkbox"
            className="dist-check"
            aria-label={`Order ${line.sku}`}
            checked={Boolean(pick?.ticked)}
            disabled={!offer}
            onChange={(event) => patch(line.variantId, { ticked: event.target.checked })}
          />
        </td>
        <td>
          <span className="cell-strong">{line.name}</span>
          <span className="cell-sub">{[line.sku, line.shortDescription].filter(Boolean).join(" · ")}</span>
          {line.draftOrderId ? (
            <span className="cell-sub">
              <button type="button" className="text-btn" onClick={() => navigate(`${ORDERS}/${line.draftOrderId}`)}>
                Already on draft {line.draftOrderNumber}
              </button>
            </span>
          ) : null}
        </td>
        <td>
          {quantityText(line.onHand)} {line.sellingUnit}
          {incoming.length ? <span className="cell-sub">+ {incoming.join(", ")}</span> : null}
        </td>
        <td>
          {quantityText(line.trigger)}
          <span className="cell-sub">{line.methodLabel}</span>
        </td>
        <td>
          {!offer ? (
            <>
              <span className="pill pill-warn">No supplier</span>
              <span className="cell-sub">
                <button type="button" className="text-btn" onClick={() => navigate(`/products/${line.productId}/skus/${line.variantId}`)}>
                  Add a supplier
                </button>
              </span>
            </>
          ) : line.offers.length > 1 ? (
            <CellSelect
              label={`Supplier for ${line.sku}`}
              value={offer.supplierId}
              options={line.offers.map((item) => ({ value: item.supplierId, label: item.supplierName }))}
              onChange={(supplierId) => chooseSupplier(line, supplierId)}
            />
          ) : (
            <>
              {offer.supplierName}
              {offer.supplierSku ? <span className="cell-sub">{offer.supplierSku}</span> : null}
            </>
          )}
        </td>
        <td>
          {offer ? (
            <>
              <CellInput label={`Quantity of ${line.sku}`} value={pick?.quantity ?? ""} onChange={(value) => patch(line.variantId, { quantity: value })} />
              <span className="cell-sub">
                {offer.unitQuantity === 1 ? offer.unitName : `${offer.unitName} of ${quantityText(offer.unitQuantity)} · ${quantityText(quantity * offer.unitQuantity)} ${line.sellingUnit}`}
              </span>
            </>
          ) : (
            <span className="cell-sub">Needs {quantityText(line.need)}</span>
          )}
        </td>
        <td>
          {offer ? (
            <>
              {moneyText(quantity * offer.unitCost)}
              <span className="cell-sub">
                {moneyText(offer.unitCost)} per {offer.unitName}
              </span>
            </>
          ) : (
            "—"
          )}
        </td>
      </tr>
    );
  }

  const store = data?.locations.find((item) => item.id === filter.locationId)?.name ?? "this store";

  return (
    <>
      <div className="list-metrics">
        <section className="metric-grid">
          <MetricCard label="Items to order" value={String(lines.length)} detail={`at ${store}`} />
          <MetricCard label="Ticked to order" value={String(ticked.length)} detail={`${supplierCount} ${supplierCount === 1 ? "supplier" : "suppliers"}`} />
          <MetricCard label="Order value" value={moneyText(orderValue)} detail="Ex tax, ticked items" />
          <MetricCard label="Already on a draft" value={String(onDrafts)} detail="Left unticked" />
        </section>
      </div>
      <div className="filter-row filter-row-wide">
        <SelectField label="Store" value={filter.locationId} options={(data?.locations ?? []).map((item) => ({ value: item.id, label: item.name }))} onChange={(value) => change("locationId", value)} />
        <SelectField
          label="Supplier"
          value={filter.supplierId}
          options={[{ value: "", label: "All suppliers" }, ...(data?.suppliers ?? []).map((item) => ({ value: item.id, label: item.name }))]}
          onChange={(value) => change("supplierId", value)}
        />
        <SelectField
          label="Category"
          value={filter.categoryId}
          options={[{ value: "", label: "All categories" }, ...(data?.categories ?? []).map((item) => ({ value: item.id, label: item.name }))]}
          onChange={(value) => change("categoryId", value)}
        />
        <SelectField
          label="Brand"
          value={filter.brandId}
          options={[{ value: "", label: "All brands" }, ...(data?.brands ?? []).map((item) => ({ value: item.id, label: item.name }))]}
          onChange={(value) => change("brandId", value)}
        />
        <TextField label="Search" placeholder="Product, SKU or barcode" value={search} onChange={setSearch} />
      </div>
      <p className="calc-line list-note">
        Items at or below their reorder level, topped up in the supplier's pack, after stock already on order or on its way. Ticked items become draft purchase orders, one per supplier,
        and go through approval as usual.
      </p>
      {created.length ? (
        <section className="notice-row is-plain">
          <p className="cell-strong">{created.length === 1 ? "Draft order created" : `${created.length} draft orders created`}</p>
          {created.map((order) => (
            <p key={order.id} className="calc-line">
              <button type="button" className="text-btn" onClick={() => navigate(`${ORDERS}/${order.id}`)}>
                {order.number}
              </button>{" "}
              · {order.supplierName} · {order.lineCount} {order.lineCount === 1 ? "line" : "lines"} · {moneyText(order.total)}
            </p>
          ))}
        </section>
      ) : null}
      {result && result.levelsSet === 0 && !filtered ? (
        <section className="notice-row is-plain">
          <p className="cell-strong">No stock levels at {result.locationName} yet</p>
          <p className="calc-line">Set a minimum or a reorder point for the items this store keeps, then suggestions appear here.</p>
          <div>
            <Button variant="secondary" onClick={() => navigate(`${STOCK_LEVELS}?locationId=${filter.locationId}`)}>
              Set stock levels
            </Button>
          </div>
        </section>
      ) : (
        <div className="list-sheet">
          <div className={loading ? "table-wrap is-loading" : "table-wrap"}>
            <TableLoader loading={loading} />
            <table className="record-table">
              <thead>
                <tr>
                  <th />
                  <th>Item</th>
                  <th>Stock</th>
                  <th>Reorder at</th>
                  <th>Supplier</th>
                  <th>Order</th>
                  <th>Cost</th>
                </tr>
              </thead>
              <tbody>
                {groups.length === 0 ? (
                  <tr>
                    <td className="empty-cell" colSpan={7}>
                      {!result ? "Loading suggestions." : filtered ? "No items to order match these filters." : "Nothing is at or below its reorder point."}
                    </td>
                  </tr>
                ) : (
                  groups.map((group) => {
                    const ids = group.lines.filter((line) => line.offers.length).map((line) => line.variantId);
                    const allTicked = ids.length > 0 && ids.every((id) => picks[id]?.ticked);
                    return [
                      <tr key={`group-${group.key}`} className="group-row">
                        <td>
                          {ids.length ? (
                            <input
                              type="checkbox"
                              className="dist-check"
                              aria-label={`Order everything from ${group.name}`}
                              checked={allTicked}
                              onChange={(event) => tickGroup(ids, event.target.checked)}
                            />
                          ) : null}
                        </td>
                        <td colSpan={6}>
                          <div className="group-head">
                            <span className="cell-strong">{group.name}</span>
                            <span className="calc-line">
                              {group.ticked} of {group.lines.length} ticked
                              {group.ticked ? ` · ${moneyText(group.value)} ex tax` : ""}
                              {group.leadTimeDays ? ` · about ${group.leadTimeDays} ${group.leadTimeDays === 1 ? "day" : "days"} to arrive` : ""}
                            </span>
                          </div>
                          {group.underMinimum ? (
                            <span className="cell-sub">
                              <span className="pill pill-warn">Under the {moneyText(group.minimumOrderValue ?? 0)} minimum order</span>
                            </span>
                          ) : null}
                        </td>
                      </tr>,
                      ...group.lines.map(renderLine),
                    ];
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
      {lines.length ? (
        <div className="matrix-save">
          <p className="calc-line">
            <strong>
              {ticked.length} {ticked.length === 1 ? "item" : "items"} · {moneyText(orderValue)} ex tax
            </strong>
            {data && !data.canOrder ? " · Creating purchase orders needs the Manage purchasing permission." : ""}
          </p>
          <div className="line-action">
            <Button variant="primary" loading={creating} disabled={!data?.canOrder || ticked.length === 0} onClick={createDrafts}>
              {supplierCount > 1 ? `Create ${supplierCount} draft orders` : "Create draft order"}
            </Button>
          </div>
        </div>
      ) : null}
    </>
  );
}
