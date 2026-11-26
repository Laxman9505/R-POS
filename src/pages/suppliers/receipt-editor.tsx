import { useEffect, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { AreaSelect } from "../../components/catalogue/AreaSelect";
import { EditorScreen } from "../../components/catalogue/EditorScreen";
import { Button, CheckboxField, SelectField, TextAreaField, TextField } from "../../components/form-items";
import { ConfirmDialog, MetricCard, PageHeading, Panel, ScreenLoader, useToast } from "../../components/ui";
import { FEATURE_MAP } from "../../constants/featureMap";
import { readApiError } from "../../helpers/apiError";
import { useFeatureAccess } from "../../hooks/useFeatureAccess";
import { getPurchasingFormData, type PurchasingFormData } from "../../services/formDataApi";
import {
  createGoodsReceipt,
  deleteGoodsReceipt,
  getGoodsReceipt,
  getPurchaseOrder,
  listSupplierInvoices,
  searchPurchasingItems,
  updateGoodsReceipt,
  type GoodsReceipt,
  type GoodsReceiptSave,
  type PurchaseOrder,
  type PurchasingItem,
  type SupplierInvoiceListItem,
} from "../../services/purchasingApi";
import { searchStockItems, type StockBatchOption } from "../../services/stockApi";
import { batchLabel } from "../inventory/model";
import { LABELS } from "../labels/model";
import { HistoryPanel } from "../../components/catalogue/HistoryPanel";
import { PrintButton, PrintDocument } from "../../components/catalogue/PrintDocument";
import { PurchasingItemSearch, totalRows, TotalsList } from "./bits";
import { badNumber, blank, costForUnit, CREDITS, dateInput, documentTotals, INVOICE_STATUS, INVOICES, lineKey, moneyText, NEW_BATCH, numberOr, optionLabel, ORDERS, plural, quantityText, RECEIPT_STATUS, type ReceiptLineDraft, RECEIPTS, shipToDefault } from "./model";

const EXPIRING_DATE_TYPES = ["use_by", "expiry"];

type ReceiptForm = {
  supplierId: string;
  locationId: string;
  supplierReference: string;
  note: string;
  creditShortages: boolean;
  lines: ReceiptLineDraft[];
};

type Loaded = {
  data: PurchasingFormData;
  receipt: GoodsReceipt | null;
  order: PurchaseOrder | null;
  stock: Record<string, { trackBatches: boolean; batches: StockBatchOption[] }>;
};

export default function ReceiptEditor() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const [params] = useSearchParams();
  const [loaded, setLoaded] = useState<Loaded | null>(null);

  useEffect(() => {
    let live = true;
    setLoaded(null);
    (async () => {
      const [data, receipt] = await Promise.all([getPurchasingFormData(), id ? getGoodsReceipt(id) : Promise.resolve(null)]);
      const orderId = receipt ? receipt.purchaseOrderId : params.get("orderId");
      const order = orderId && (!receipt || receipt.status === "draft") ? await getPurchaseOrder(orderId) : null;
      const variantIds = [...new Set([...(order?.lines.map((line) => line.variantId) || []), ...(receipt?.lines.map((line) => line.variantId) || [])])];
      const found = receipt?.status === "posted" ? [] : await Promise.all(variantIds.map((variantId) => searchStockItems("", variantId)));
      const stock = Object.fromEntries(found.flat().map((item) => [item.variantId, { trackBatches: item.trackBatches, batches: item.batches }]));
      return { data, receipt, order, stock };
    })()
      .then((result) => {
        if (live) {
          setLoaded(result);
        }
      })
      .catch((error) => {
        if (live) {
          toast.error(readApiError(error));
          navigate(RECEIPTS);
        }
      });
    return () => {
      live = false;
    };
  }, [id, navigate, params, toast]);

  if (!loaded) {
    return <ScreenLoader label="Loading delivery" />;
  }
  if (loaded.receipt && loaded.receipt.status === "posted") {
    return <ReceiptView receipt={loaded.receipt} data={loaded.data} />;
  }
  return <ReceiptBuilder key={loaded.receipt?.id || "new"} {...loaded} onSaved={(receipt) => setLoaded({ ...loaded, receipt })} />;
}

function unitCostFor(unitCost: number, discountPercent: number) {
  return Math.round(unitCost * (1 - discountPercent / 100) * 10000) / 10000;
}

function initialForm({ data, receipt, order, stock }: Loaded): ReceiptForm {
  const stockFor = (variantId: string) => stock[variantId] || { trackBatches: false, batches: [] };
  if (receipt) {
    return {
      supplierId: receipt.supplierId,
      locationId: receipt.locationId,
      supplierReference: receipt.supplierReference || "",
      note: receipt.note || "",
      creditShortages: false,
      lines: receipt.lines.map((line) => {
        const orderLine = order?.lines.find((entry) => entry.id === line.purchaseOrderLineId);
        return {
          key: lineKey(),
          purchaseOrderLineId: line.purchaseOrderLineId,
          variantId: line.variantId,
          sku: line.sku,
          name: line.productName,
          barcode: line.barcode || "",
          ...stockFor(line.variantId),
          units: [{ name: line.unitName, baseQuantity: line.unitQuantity }],
          unitName: line.unitName,
          ordered: orderLine ? orderLine.quantity : null,
          received: orderLine ? orderLine.receivedQuantity : null,
          quantity: String(line.quantity),
          unitCost: String(line.unitCost),
          batchId: line.newLotCode ? NEW_BATCH : line.batchId || "",
          areaId: line.areaId || "",
          newLotCode: line.newLotCode || "",
          newDateType: line.newDateType || "use_by",
          newExpiryDate: dateInput(line.newExpiryDate),
          note: line.note || "",
        };
      }),
    };
  }
  if (order) {
    return {
      supplierId: order.supplierId,
      locationId: order.locationId,
      supplierReference: "",
      note: "",
      creditShortages: false,
      lines: order.lines
        .filter((line) => line.outstandingQuantity > 0)
        .map((line) => {
          const known = stockFor(line.variantId);
          return {
            key: lineKey(),
            purchaseOrderLineId: line.id,
            variantId: line.variantId,
            sku: line.sku,
            name: line.productName,
            barcode: line.barcode || "",
            ...known,
            units: [{ name: line.unitName, baseQuantity: line.unitQuantity }],
            unitName: line.unitName,
            ordered: line.quantity,
            received: line.receivedQuantity,
            quantity: String(line.outstandingQuantity),
            unitCost: String(unitCostFor(line.unitCost, line.discountPercent)),
            batchId: known.trackBatches ? NEW_BATCH : "",
            areaId: "",
            newLotCode: "",
            newDateType: "use_by",
            newExpiryDate: "",
            note: "",
          };
        }),
    };
  }
  const location = shipToDefault(data.locations);
  return { supplierId: "", locationId: location?.id || "", supplierReference: "", note: "", creditShortages: false, lines: [] };
}

function buildReceipt(form: ReceiptForm, order: PurchaseOrder | null, post: boolean) {
  const errors: Record<string, string> = {};
  if (!order && !form.supplierId) {
    errors.supplierId = "Choose a supplier.";
  }
  if (!order && !form.locationId) {
    errors.locationId = "Choose the location that received the stock.";
  }
  const counted = form.lines.filter((line) => numberOr(line.quantity) > 0);
  if (counted.length === 0) {
    errors.lines = "Enter the quantity received for at least one item.";
  }
  form.lines.forEach((line, index) => {
    const label = `Line ${index + 1}`;
    let error = "";
    if (badNumber(line.quantity)) {
      error = `${label}: quantity cannot be negative.`;
    } else if (badNumber(line.unitCost, { allowEmpty: false })) {
      error = `${label}: enter a unit cost of zero or more.`;
    } else if (numberOr(line.quantity) > 0 && post && line.trackBatches && !line.batchId) {
      error = `${label}: choose or enter a batch for ${line.sku}.`;
    } else if (line.batchId === NEW_BATCH && numberOr(line.quantity) > 0 && !line.newLotCode.trim()) {
      error = `${label}: enter the batch or lot number.`;
    } else if (line.batchId === NEW_BATCH && numberOr(line.quantity) > 0 && EXPIRING_DATE_TYPES.includes(line.newDateType) && !line.newExpiryDate) {
      error = `${label}: enter the use-by or expiry date.`;
    }
    if (error) {
      errors[`line-${line.key}`] = error;
    }
  });
  const request: GoodsReceiptSave = {
    purchaseOrderId: order?.id || null,
    supplierId: order ? null : form.supplierId,
    locationId: order ? null : form.locationId,
    supplierReference: blank(form.supplierReference),
    note: blank(form.note),
    post,
    creditShortages: post && form.creditShortages,
    lines: counted.map((line) => ({
      purchaseOrderLineId: line.purchaseOrderLineId,
      variantId: line.variantId,
      unitName: line.unitName,
      quantity: Number(line.quantity),
      unitCost: Number(line.unitCost),
      batchId: line.batchId && line.batchId !== NEW_BATCH ? line.batchId : null,
      areaId: line.areaId || null,
      newBatch: line.batchId === NEW_BATCH ? { lotCode: line.newLotCode.trim(), dateType: line.newDateType, expiryDate: line.newExpiryDate || null } : null,
      actualWeight: null,
      note: blank(line.note),
    })),
  };
  return { errors, request };
}

function lineFromItem(item: PurchasingItem, batches: StockBatchOption[]): ReceiptLineDraft {
  const unit = item.units.find((entry) => entry.name === item.defaultUnitName) || item.units[0];
  return {
    key: lineKey(),
    purchaseOrderLineId: null,
    variantId: item.variantId,
    sku: item.sku,
    name: item.name,
    barcode: unit?.barcode || "",
    trackBatches: item.trackBatches,
    batches,
    units: item.units,
    unitName: unit?.name || "Each",
    ordered: null,
    received: null,
    quantity: "",
    unitCost: String(unit?.supplierCostExTax ?? item.buyPriceExTax ?? Math.round(item.averageCostExTax * 100) / 100),
    batchId: item.trackBatches ? NEW_BATCH : "",
    areaId: "",
    newLotCode: "",
    newDateType: "use_by",
    newExpiryDate: "",
    note: "",
  };
}

function ReceiptBuilder({ data, receipt, order, stock, onSaved }: Loaded & { onSaved: (receipt: GoodsReceipt) => void }) {
  const navigate = useNavigate();
  const toast = useToast();
  const [form, setForm] = useState<ReceiptForm>(() => initialForm({ data, receipt, order, stock }));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [confirmPost, setConfirmPost] = useState(false);

  function set<K extends keyof ReceiptForm>(key: K, value: ReceiptForm[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function patchLine(key: string, values: Partial<ReceiptLineDraft>) {
    setForm((current) => ({ ...current, lines: current.lines.map((line) => (line.key === key ? { ...line, ...values } : line)) }));
  }

  async function addItem(item: PurchasingItem) {
    try {
      const found = await searchStockItems("", item.variantId);
      set("lines", [...form.lines, lineFromItem(item, found[0]?.batches || [])]);
    } catch (error) {
      toast.error(readApiError(error));
    }
  }

  async function save(post: boolean) {
    const built = buildReceipt(form, order, post);
    setErrors(built.errors);
    if (Object.keys(built.errors).length > 0) {
      toast.error(Object.values(built.errors)[0]);
      return;
    }
    setSaving(true);
    try {
      const saved = receipt ? await updateGoodsReceipt(receipt.id, built.request) : await createGoodsReceipt(built.request);
      toast.success(post ? `${saved.number} posted to stock.` : `${saved.number} saved for review.`);
      navigate(`${RECEIPTS}/${saved.id}`, { replace: true });
      onSaved(saved);
    } catch (error) {
      toast.error(readApiError(error));
    } finally {
      setSaving(false);
      setConfirmPost(false);
    }
  }

  async function remove() {
    if (!receipt) {
      return;
    }
    try {
      await deleteGoodsReceipt(receipt.id);
      toast.success("Draft delivery deleted.");
      navigate(order ? `${ORDERS}/${order.id}` : RECEIPTS);
    } catch (error) {
      toast.error(readApiError(error));
    }
  }

  const totals = documentTotals(
    form.lines.map((line) => ({ quantity: numberOr(line.quantity), unitCost: numberOr(line.unitCost), discountPercent: 0, taxRate: 0 })),
    "exclusive",
    0,
  );
  const short = order ? form.lines.some((line) => line.ordered !== null && numberOr(line.quantity) + (line.received || 0) < line.ordered) : false;
  const supplierName = order?.supplierName || data.suppliers.find((entry) => entry.id === form.supplierId)?.name;
  const backTo = order ? `${ORDERS}/${order.id}` : RECEIPTS;

  function batchOptions(line: ReceiptLineDraft) {
    return [
      ...(line.trackBatches ? [] : [{ value: "", label: "No batch" }]),
      ...line.batches.map((batch) => ({ value: batch.id, label: batchLabel(batch, data.batchDateTypes) })),
      { value: NEW_BATCH, label: "New batch…" },
    ];
  }

  return (
    <>
      <EditorScreen
        title={receipt ? `Review delivery ${receipt.number}` : order ? `Receive ${order.number}` : "Receive without an order"}
        context={[supplierName, order ? `deliver to ${order.locationName}` : null].filter(Boolean).join(" · ")}
        backTo={backTo}
        backLabel={order ? order.number : "Deliveries"}
        saving={saving}
        saveLabel="Post to stock"
        onSubmit={() => setConfirmPost(true)}
        onDelete={receipt ? () => setConfirmDelete(true) : undefined}
        secondaryAction={
          <Button variant="secondary" type="button" disabled={saving} onClick={() => save(false)}>
            Save for review
          </Button>
        }
        wide
      >
        <div className="form">
          <p className="form-section">Delivery</p>
          {order ? null : (
            <div className="form-row">
              <SelectField
                label="Supplier"
                placeholder="Choose a supplier"
                value={form.supplierId}
                error={errors.supplierId}
                options={data.suppliers.map((entry) => ({ value: entry.id, label: entry.name }))}
                onChange={(supplierId) => set("supplierId", supplierId)}
              />
              <SelectField
                label="Received at"
                value={form.locationId}
                error={errors.locationId}
                options={data.locations.filter((entry) => !entry.headOfficeSupplyOnly).map((entry) => ({ value: entry.id, label: entry.name }))}
                onChange={(locationId) => setForm((value) => ({ ...value, locationId, lines: value.lines.map((line) => ({ ...line, areaId: "" })) }))}
              />
            </div>
          )}
          <div className="form-row">
            <TextField
              label="Docket or invoice number"
              placeholder="INV-10432"
              hint="Each number can be used once per supplier, so the same delivery is not entered twice."
              value={form.supplierReference}
              maxLength={60}
              onChange={(value) => set("supplierReference", value)}
            />
            <TextField label="Note" placeholder="Optional" value={form.note} maxLength={500} onChange={(value) => set("note", value)} />
          </div>

          <p className="form-section">Items received</p>
          {order ? <p className="calc-line">Lines start at the quantity still to come. Change them to what actually arrived; leave 0 for anything missing.</p> : null}
          {errors.lines ? <p className="field-error">{errors.lines}</p> : null}
          {form.lines.map((line) => (
            <div className="line-card" key={line.key}>
              <div className="line-card-head">
                <p className="form-subhead">
                  {line.sku} · {line.name}
                  {line.barcode ? ` · barcode ${line.barcode}` : ""}
                  {line.ordered !== null ? ` · ordered ${quantityText(line.ordered)} ${line.unitName}, received ${quantityText(line.received || 0)}` : ""}
                </p>
                {order ? null : (
                  <button
                    type="button"
                    className="text-btn"
                    onClick={() =>
                      set(
                        "lines",
                        form.lines.filter((entry) => entry.key !== line.key),
                      )
                    }
                  >
                    Remove
                  </button>
                )}
              </div>
              <div className="adjust-line">
                {order ? null : (
                  <SelectField
                    label="Unit"
                    value={line.unitName}
                    options={line.units.map((unit) => ({ value: unit.name, label: unit.baseQuantity === 1 ? unit.name : `${unit.name} (${quantityText(unit.baseQuantity)})` }))}
                    onChange={(unitName) => patchLine(line.key, { unitName, unitCost: costForUnit(line.units, line.unitName, unitName, line.unitCost) })}
                  />
                )}
                <TextField label={`Received (${line.unitName})`} type="number" placeholder="0" value={line.quantity} onChange={(quantity) => patchLine(line.key, { quantity })} />
                <TextField
                  label={order && order.taxMode === "inclusive" ? "Unit cost inc tax" : "Unit cost ex tax"}
                  type="number"
                  placeholder="0.00"
                  value={line.unitCost}
                  onChange={(unitCost) => patchLine(line.key, { unitCost })}
                />
                {line.trackBatches || line.batches.length > 0 ? (
                  <SelectField label="Batch" value={line.batchId} options={batchOptions(line)} onChange={(batchId) => patchLine(line.key, { batchId })} />
                ) : null}
                <AreaSelect areas={data.areas} locationId={order?.locationId || form.locationId} label="Put away to" value={line.areaId} onChange={(areaId) => patchLine(line.key, { areaId })} />
              </div>
              {line.batchId === NEW_BATCH ? (
                <div className="adjust-line">
                  <TextField
                    label="Batch or lot number"
                    placeholder="LOT-1042"
                    maxLength={60}
                    value={line.newLotCode}
                    onChange={(newLotCode) => patchLine(line.key, { newLotCode })}
                  />
                  <SelectField label="Date type" value={line.newDateType} options={data.batchDateTypes} onChange={(newDateType) => patchLine(line.key, { newDateType })} />
                  <TextField label="Date" type="date" value={line.newExpiryDate} onChange={(newExpiryDate) => patchLine(line.key, { newExpiryDate })} />
                </div>
              ) : null}
              {line.ordered !== null && numberOr(line.quantity) + (line.received || 0) > line.ordered ? (
                <p className="notice-row">More than ordered. This is refused unless the over-delivery allowance in purchasing settings covers it.</p>
              ) : null}
              {errors[`line-${line.key}`] ? <p className="field-error">{errors[`line-${line.key}`]}</p> : null}
            </div>
          ))}
          {order ? null : <PurchasingItemSearch supplierId={form.supplierId || null} onPick={addItem} />}

          <TotalsList totals={totals} />
          {short ? (
            <CheckboxField
              label="Close the order and raise a credit note for what did not arrive"
              tip="Leave this off if the supplier will send the rest later."
              checked={form.creditShortages}
              onChange={(creditShortages) => set("creditShortages", creditShortages)}
            />
          ) : null}
          <p className="calc-line">
            Posting adds the stock at this location straight away at the unit cost, which also updates the average cost. Items under an active recall go into quarantine. A posted
            delivery cannot be changed; raise a credit note for any problem.
          </p>
        </div>
      </EditorScreen>
      <ConfirmDialog
        open={confirmPost}
        title="Post this delivery"
        message="Add the received quantities to stock now?"
        confirmLabel="Post to stock"
        busy={saving}
        onConfirm={() => save(true)}
        onClose={() => setConfirmPost(false)}
      />
      <ConfirmDialog
        open={confirmDelete}
        title="Delete draft delivery"
        message="Delete this draft? Nothing has been added to stock yet."
        confirmLabel="Delete"
        onConfirm={remove}
        onClose={() => setConfirmDelete(false)}
      />
    </>
  );
}

function ReceiptView({ receipt, data }: { receipt: GoodsReceipt; data: PurchasingFormData }) {
  const navigate = useNavigate();
  const access = useFeatureAccess();
  const [invoices, setInvoices] = useState<SupplierInvoiceListItem[]>([]);

  useEffect(() => {
    let live = true;
    listSupplierInvoices({ page: 1, pageSize: 20, searchKeywords: "", sort: "", goodsReceiptId: receipt.id })
      .then((result) => {
        if (live) {
          setInvoices(result.data.filter((invoice) => invoice.status !== "cancelled"));
        }
      })
      .catch(() => undefined);
    return () => {
      live = false;
    };
  }, [receipt.id]);
  const quarantined = receipt.lines.filter((line) => line.status === "quarantine");
  const units = receipt.lines.reduce((sum, line) => sum + line.baseQuantity, 0);
  const showArea = receipt.lines.some((line) => line.areaName);
  return (
    <>
      <PageHeading
        backTo={receipt.purchaseOrderId ? `${ORDERS}/${receipt.purchaseOrderId}` : RECEIPTS}
        backLabel={receipt.purchaseOrderNumber || "Deliveries"}
        title={`Delivery ${receipt.number}`}
        context={`${receipt.supplierName} · ${receipt.locationName}`}
        action={
          <>
            <PrintButton />
            {access.can(FEATURE_MAP.modules.labels) ? (
              <Button icon="print" variant="secondary" onClick={() => navigate(`${LABELS}?source=delivery&id=${receipt.id}`)}>
                Print labels
              </Button>
            ) : null}
            <Button variant="secondary" onClick={() => navigate(`${CREDITS}/new?receiptId=${receipt.id}`)}>
              Raise credit note
            </Button>
            <Button variant="primary" onClick={() => navigate(`${INVOICES}/new?receiptId=${receipt.id}`)}>
              Enter supplier invoice
            </Button>
          </>
        }
      />
      <PrintDocument
        business={data.business}
        title="Goods received note"
        number={receipt.number}
        status={receipt.statusLabel}
        parties={[
          { label: "Supplier", lines: [receipt.supplierName, receipt.supplierReference ? `Docket or invoice ${receipt.supplierReference}` : null] },
          { label: "Received at", lines: [receipt.locationName] },
        ]}
        details={[
          ["Received", receipt.receivedAt ? new Date(receipt.receivedAt).toLocaleString() : null],
          ["Received by", receipt.receivedByName],
          ["Purchase order", receipt.purchaseOrderNumber],
          ["Prices", optionLabel(data.taxModes, receipt.taxMode)],
        ]}
        columns={[
          { label: "SKU" },
          { label: "Item" },
          { label: "Batch" },
          ...(showArea ? [{ label: "Area" }] : []),
          { label: "Received", end: true },
          { label: "Status" },
          { label: "Unit cost", end: true },
          { label: "Amount", end: true },
        ]}
        rows={receipt.lines.map((line) => [
          line.sku,
          line.barcode ? `${line.productName} · ${line.barcode}` : line.productName,
          line.lotCode || "",
          ...(showArea ? [line.areaName || ""] : []),
          `${quantityText(line.quantity)} ${line.unitName}`,
          line.status === "quarantine" ? "Quarantine" : "Sellable",
          moneyText(line.unitCost),
          moneyText(line.lineTotal),
        ])}
        summary={totalRows(receipt.totals, data.business.currencyCode)}
        notes={receipt.note}
      />
      <div className="doc-case">
        <p className="calc-line">
          <span className={RECEIPT_STATUS[receipt.status]}>{receipt.statusLabel}</span> Received {receipt.receivedAt ? new Date(receipt.receivedAt).toLocaleString() : ""}
          {receipt.receivedByName ? ` by ${receipt.receivedByName}` : ""}.
          {receipt.shortageCreditNoteId ? (
            <>
              {" "}
              Shortage claimed on <Link to={`${CREDITS}/${receipt.shortageCreditNoteId}`}>{receipt.shortageCreditNoteNumber}</Link>.
            </>
          ) : null}
        </p>
        {quarantined.length > 0 ? (
          <p className="notice-row is-bad">{plural(quarantined.length, "line", "lines")} went into quarantine because the item or batch is under an active recall.</p>
        ) : null}
        <section className="metric-grid">
          <MetricCard label="Value" value={moneyText(receipt.total)} detail={optionLabel(data.taxModes, receipt.taxMode)} />
          <MetricCard label="Lines" value={String(receipt.lineCount)} detail={`${quantityText(units)} units into stock`} />
          <MetricCard
            label="Order"
            value={receipt.purchaseOrderNumber || "None"}
            detail={receipt.purchaseOrderNumber ? "Received against the order" : "Received without an order"}
          />
          <MetricCard label="Docket or invoice" value={receipt.supplierReference || "—"} detail="Supplier's number" />
        </section>
        <Panel title="Items received">
          <div className="table-wrap">
            <table className="record-table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Batch</th>
                  {showArea ? <th>Area</th> : null}
                  <th>Received</th>
                  <th>Status</th>
                  <th>Unit cost</th>
                  <th>Line total</th>
                </tr>
              </thead>
              <tbody>
                {receipt.lines.map((line) => (
                  <tr key={line.id}>
                    <td>
                      <Link to={`/products/${line.productId}/skus/${line.variantId}`} className="cell-strong">
                        {line.sku}
                      </Link>
                      <span className="cell-sub">
                        {line.productName}
                        {line.barcode ? ` · ${line.barcode}` : ""}
                        {line.note ? ` · ${line.note}` : ""}
                      </span>
                    </td>
                    <td>{line.lotCode || "—"}</td>
                    {showArea ? <td>{line.areaName}</td> : null}
                    <td>
                      {quantityText(line.quantity)} {line.unitName}
                      {line.unitQuantity !== 1 ? <span className="cell-sub">{quantityText(line.baseQuantity)} each</span> : null}
                    </td>
                    <td>{line.status === "quarantine" ? <span className="pill pill-bad">Quarantine</span> : <span className="pill">Sellable</span>}</td>
                    <td>{moneyText(line.unitCost)}</td>
                    <td>{moneyText(line.lineTotal)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <TotalsList totals={receipt.totals} />
          {receipt.note ? <p className="calc-line">{receipt.note}</p> : null}
        </Panel>
        <Panel title="Supplier invoices" note={invoices.length === 0 ? "No invoice entered for this delivery yet." : undefined}>
          {invoices.length > 0 ? (
            <ul className="target-list">
              {invoices.map((invoice) => (
                <li key={invoice.id} className="line-card">
                  <div className="line-card-head">
                    <Link to={`${INVOICES}/${invoice.id}`}>{`${invoice.number} · ${invoice.supplierInvoiceNumber}`}</Link>
                    <span>
                      <span className={INVOICE_STATUS[invoice.status]}>{invoice.statusLabel}</span> {moneyText(invoice.total)}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          ) : null}
        </Panel>
        <HistoryPanel events={receipt.events} />
      </div>
    </>
  );
}
