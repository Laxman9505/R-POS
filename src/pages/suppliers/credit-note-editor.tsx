import { useEffect, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { AreaSelect } from "../../components/catalogue/AreaSelect";
import { EditorScreen } from "../../components/catalogue/EditorScreen";
import { Button, SelectField, TextAreaField, TextField } from "../../components/form-items";
import { ConfirmDialog, MetricCard, PageHeading, Panel, ScreenLoader, useToast } from "../../components/ui";
import { readApiError } from "../../helpers/apiError";
import { getPurchasingFormData, primaryLocationId, type PurchasingFormData } from "../../services/formDataApi";
import {
  createCreditNote,
  getCreditNote,
  getGoodsReceipt,
  getPurchaseOrder,
  runCreditNoteAction,
  updateCreditNote,
  type CreditNote,
  type CreditNoteAction,
  type CreditNoteSave,
  type PurchasingItem,
} from "../../services/purchasingApi";
import { getRecall } from "../../services/recallApi";
import { searchStockItems, type StockBatchOption, type StockStatus } from "../../services/stockApi";
import { batchLabel } from "../inventory/model";
import { HistoryPanel } from "../../components/catalogue/HistoryPanel";
import { PrintButton, PrintDocument } from "../../components/catalogue/PrintDocument";
import { PurchasingItemSearch, totalRows, TotalsList } from "./bits";
import {
  badNumber,
  blank,
  CREDIT_STATUS,
  CREDITS,
  dateInput,
  dateText,
  documentTotals,
  lineKey,
  moneyText,
  numberOr,
  optionLabel,
  ORDERS,
  quantityText,
  RECEIPTS,
  stockMovesFor,
  today,
  treatmentNote,
  type CreditLineDraft,
} from "./model";

type CreditForm = {
  supplierId: string;
  locationId: string;
  purchaseOrderId: string | null;
  goodsReceiptId: string | null;
  recallId: string | null;
  sourceLabel: string;
  creditDate: string;
  supplierCreditNumber: string;
  supplierInvoiceNumber: string;
  returnAuthorisation: string;
  reason: string;
  resolution: string;
  returnFreight: string;
  inventoryTreatment: string;
  freightAdjustment: string;
  notes: string;
  lines: CreditLineDraft[];
};

type Seed = { form: CreditForm; batches: Record<string, StockBatchOption[]> };

export default function CreditNoteEditor() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const [params] = useSearchParams();
  const [data, setData] = useState<PurchasingFormData | null>(null);
  const [record, setRecord] = useState<CreditNote | null>(null);
  const [seed, setSeed] = useState<Seed | null>(null);

  useEffect(() => {
    let live = true;
    setSeed(null);
    (async () => {
      const [lookups, credit] = await Promise.all([getPurchasingFormData(), id ? getCreditNote(id) : Promise.resolve(null)]);
      const form = credit ? fromRecord(credit) : await fromSource(lookups, params);
      const variantIds = credit && credit.status !== "draft" ? [] : [...new Set(form.lines.map((line) => line.variantId))];
      const found = await Promise.all(variantIds.map((variantId) => searchStockItems("", variantId)));
      return { lookups, credit, form, batches: Object.fromEntries(found.flat().map((item) => [item.variantId, item.batches])) };
    })()
      .then(({ lookups, credit, form, batches }) => {
        if (live) {
          setData(lookups);
          setRecord(credit);
          setSeed({ form: { ...form, lines: form.lines.map((line) => ({ ...line, batches: batches[line.variantId] || [] })) }, batches });
        }
      })
      .catch((error) => {
        if (live) {
          toast.error(readApiError(error));
          navigate(CREDITS);
        }
      });
    return () => {
      live = false;
    };
  }, [id, navigate, params, toast]);

  if (!data || !seed) {
    return <ScreenLoader label="Loading credit note" />;
  }
  if (record && record.status !== "draft") {
    return <CreditView credit={record} data={data} onChange={setRecord} />;
  }
  return <CreditBuilder key={record?.id || "new"} data={data} record={record} seed={seed.form} onSaved={setRecord} />;
}

function blankForm(): CreditForm {
  return {
    supplierId: "",
    locationId: "",
    purchaseOrderId: null,
    goodsReceiptId: null,
    recallId: null,
    sourceLabel: "",
    creditDate: today(),
    supplierCreditNumber: "",
    supplierInvoiceNumber: "",
    returnAuthorisation: "",
    reason: "damaged",
    resolution: "supplier_credit",
    returnFreight: "supplier_arranged",
    inventoryTreatment: "remove_when_dispatched",
    freightAdjustment: "",
    notes: "",
    lines: [],
  };
}

function draftLine(values: Partial<CreditLineDraft> & Pick<CreditLineDraft, "variantId" | "sku" | "name">): CreditLineDraft {
  return {
    key: lineKey(),
    batches: [],
    batchId: "",
    areaId: "",
    supplierSku: "",
    quantity: "",
    unitCredit: "",
    taxRate: null,
    lineReason: "",
    disposition: "return_to_supplier",
    fromStatus: "sellable",
    note: "",
    ...values,
  };
}

function round4(value: number) {
  return String(Math.round(value * 10000) / 10000);
}

async function fromSource(data: PurchasingFormData, params: URLSearchParams): Promise<CreditForm> {
  const form = blankForm();
  const receiptId = params.get("receiptId");
  const orderId = params.get("orderId");
  const recallId = params.get("recallId");
  if (receiptId) {
    const receipt = await getGoodsReceipt(receiptId);
    return {
      ...form,
      supplierId: receipt.supplierId,
      locationId: receipt.locationId,
      goodsReceiptId: receipt.id,
      purchaseOrderId: receipt.purchaseOrderId,
      sourceLabel: `Delivery ${receipt.number}${receipt.purchaseOrderNumber ? ` on ${receipt.purchaseOrderNumber}` : ""}`,
      supplierInvoiceNumber: receipt.supplierReference || "",
      lines: receipt.lines.map((line) =>
        draftLine({
          variantId: line.variantId,
          sku: line.sku,
          name: line.productName,
          batchId: line.batchId || "",
          areaId: line.areaId || "",
          quantity: String(line.baseQuantity),
          unitCredit: round4((receipt.taxMode === "inclusive" ? line.unitCost / (1 + line.taxRate) : line.unitCost) / (line.unitQuantity || 1)),
          taxRate: line.taxRate,
          fromStatus: line.status,
        }),
      ),
    };
  }
  if (orderId) {
    const order = await getPurchaseOrder(orderId);
    const short = order.lines.some((line) => line.outstandingQuantity > 0);
    return {
      ...form,
      supplierId: order.supplierId,
      locationId: order.locationId,
      purchaseOrderId: order.id,
      sourceLabel: `Purchase order ${order.number}`,
      reason: short ? "short_supplied" : "damaged",
      returnFreight: short ? "no_return" : form.returnFreight,
      inventoryTreatment: short ? "keep_unchanged" : form.inventoryTreatment,
      lines: order.lines
        .filter((line) => (short ? line.outstandingQuantity > 0 : line.receivedQuantity > 0))
        .map((line) => {
          const net = line.unitCost * (1 - line.discountPercent / 100);
          return draftLine({
            variantId: line.variantId,
            sku: line.sku,
            name: line.productName,
            supplierSku: line.supplierSku || "",
            quantity: String((short ? line.outstandingQuantity : line.receivedQuantity) * line.unitQuantity),
            unitCredit: round4((order.taxMode === "inclusive" ? net / (1 + line.taxRate) : net) / (line.unitQuantity || 1)),
            taxRate: line.taxRate,
            disposition: short ? "no_stock_received" : "return_to_supplier",
            lineReason: short ? "short_supplied" : "",
          });
        }),
    };
  }
  if (recallId) {
    const recall = await getRecall(recallId);
    const rows = recall.stock.filter((row) => row.quarantine > 0);
    const locationId = rows[0]?.locationId || primaryLocationId(data.locations);
    return {
      ...form,
      supplierId: recall.supplierId || "",
      locationId,
      recallId: recall.id,
      sourceLabel: `Recall ${recall.number}`,
      reason: "quality_failure",
      notes: `Recall ${recall.number}: ${recall.name}`,
      lines: rows
        .filter((row) => row.locationId === locationId)
        .map((row) => {
          const cost = recall.lines.find((line) => line.variantId === row.variantId && (line.batchId === row.batchId || !line.batchId))?.averageCostExTax || 0;
          return draftLine({
            variantId: row.variantId,
            sku: row.sku,
            name: row.productName,
            batchId: row.batchId || "",
            areaId: row.areaId || "",
            quantity: String(row.quarantine),
            unitCredit: round4(cost),
            fromStatus: "quarantine",
          });
        }),
    };
  }
  return { ...form, locationId: primaryLocationId(data.locations) };
}

function fromRecord(credit: CreditNote): CreditForm {
  return {
    supplierId: credit.supplierId,
    locationId: credit.locationId,
    purchaseOrderId: credit.purchaseOrderId,
    goodsReceiptId: credit.goodsReceiptId,
    recallId: credit.recallId,
    sourceLabel: [
      credit.goodsReceiptNumber && `Delivery ${credit.goodsReceiptNumber}`,
      credit.purchaseOrderNumber && `Purchase order ${credit.purchaseOrderNumber}`,
      credit.recallNumber && `Recall ${credit.recallNumber}`,
    ]
      .filter(Boolean)
      .join(" · "),
    creditDate: dateInput(credit.creditDate),
    supplierCreditNumber: credit.supplierCreditNumber || "",
    supplierInvoiceNumber: credit.supplierInvoiceNumber || "",
    returnAuthorisation: credit.returnAuthorisation || "",
    reason: credit.reason,
    resolution: credit.resolution,
    returnFreight: credit.returnFreight,
    inventoryTreatment: credit.inventoryTreatment,
    freightAdjustment: credit.freightAdjustment ? String(credit.freightAdjustment) : "",
    notes: credit.notes || "",
    lines: credit.lines.map((line) =>
      draftLine({
        variantId: line.variantId,
        sku: line.sku,
        name: line.productName,
        batchId: line.batchId || "",
        areaId: line.areaId || "",
        supplierSku: line.supplierSku || "",
        quantity: String(line.quantity),
        unitCredit: String(line.unitCredit),
        taxRate: line.taxRate,
        lineReason: line.lineReason === credit.reason ? "" : line.lineReason,
        disposition: line.disposition,
        fromStatus: line.fromStatus,
        note: line.note || "",
      }),
    ),
  };
}

function buildCredit(form: CreditForm) {
  const errors: Record<string, string> = {};
  if (!form.supplierId) {
    errors.supplierId = "Choose a supplier.";
  }
  if (!form.locationId) {
    errors.locationId = "Choose the location that holds the stock.";
  }
  if (badNumber(form.freightAdjustment)) {
    errors.freightAdjustment = "Freight adjustment cannot be negative.";
  }
  if (form.lines.length === 0 && !(numberOr(form.freightAdjustment) > 0)) {
    errors.lines = "Add at least one item, or enter a freight adjustment.";
  }
  form.lines.forEach((line, index) => {
    const label = `Line ${index + 1}`;
    if (badNumber(line.quantity, { allowEmpty: false }) || Number(line.quantity) <= 0) {
      errors[`line-${line.key}`] = `${label}: quantity must be greater than zero.`;
    } else if (badNumber(line.unitCredit, { allowEmpty: false })) {
      errors[`line-${line.key}`] = `${label}: enter a unit credit of zero or more.`;
    }
  });
  const request: CreditNoteSave = {
    supplierId: form.supplierId || null,
    locationId: form.locationId || null,
    purchaseOrderId: form.goodsReceiptId ? null : form.purchaseOrderId,
    goodsReceiptId: form.goodsReceiptId,
    recallId: form.recallId,
    creditDate: form.creditDate || today(),
    supplierCreditNumber: blank(form.supplierCreditNumber),
    supplierInvoiceNumber: blank(form.supplierInvoiceNumber),
    returnAuthorisation: blank(form.returnAuthorisation),
    reason: form.reason,
    resolution: form.resolution,
    returnFreight: form.returnFreight,
    inventoryTreatment: form.inventoryTreatment,
    freightAdjustment: numberOr(form.freightAdjustment),
    notes: blank(form.notes),
    lines: form.lines.map((line) => ({
      variantId: line.variantId,
      batchId: line.batchId || null,
      areaId: line.areaId || null,
      supplierSku: blank(line.supplierSku),
      quantity: Number(line.quantity),
      unitCredit: Number(line.unitCredit),
      taxRate: line.taxRate,
      lineReason: line.lineReason || null,
      disposition: line.disposition,
      fromStatus: line.fromStatus,
      note: blank(line.note),
    })),
  };
  return { errors, request };
}

function CreditBuilder({ data, record, seed, onSaved }: { data: PurchasingFormData; record: CreditNote | null; seed: CreditForm; onSaved: (credit: CreditNote) => void }) {
  const navigate = useNavigate();
  const toast = useToast();
  const [form, setForm] = useState<CreditForm>(seed);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [confirm, setConfirm] = useState<"submit" | "cancel" | null>(null);
  const linked = Boolean(form.goodsReceiptId || form.purchaseOrderId);

  function set<K extends keyof CreditForm>(key: K, value: CreditForm[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function patchLine(key: string, values: Partial<CreditLineDraft>) {
    setForm((current) => ({ ...current, lines: current.lines.map((line) => (line.key === key ? { ...line, ...values } : line)) }));
  }

  async function addItem(item: PurchasingItem) {
    try {
      const found = await searchStockItems("", item.variantId);
      set("lines", [
        ...form.lines,
        draftLine({
          variantId: item.variantId,
          sku: item.sku,
          name: item.name,
          batches: found[0]?.batches || [],
          supplierSku: item.supplierSku || "",
          unitCredit: round4(item.buyPriceExTax ?? item.averageCostExTax),
          taxRate: item.taxRate,
        }),
      ]);
    } catch (error) {
      toast.error(readApiError(error));
    }
  }

  async function save() {
    const built = buildCredit(form);
    setErrors(built.errors);
    if (Object.keys(built.errors).length > 0) {
      toast.error(Object.values(built.errors)[0]);
      return null;
    }
    setSaving(true);
    try {
      return record ? await updateCreditNote(record.id, built.request) : await createCreditNote(built.request);
    } catch (error) {
      toast.error(readApiError(error));
      return null;
    } finally {
      setSaving(false);
    }
  }

  async function saveDraft() {
    const saved = await save();
    if (saved) {
      toast.success(`${saved.number} saved as a draft.`);
      navigate(`${CREDITS}/${saved.id}`, { replace: true });
      onSaved(saved);
    }
  }

  async function finish(action: CreditNoteAction) {
    setConfirm(null);
    const saved = action === "cancel" && record ? record : await save();
    if (!saved) {
      return;
    }
    setSaving(true);
    let current = saved;
    try {
      current = await runCreditNoteAction(saved.id, action);
      toast.success(action === "submit" ? `${current.number} submitted to the supplier.` : `${current.number} cancelled.`);
    } catch (error) {
      toast.error(readApiError(error));
    } finally {
      setSaving(false);
    }
    navigate(`${CREDITS}/${current.id}`, { replace: true });
    onSaved(current);
  }

  const totals = documentTotals(
    form.lines.map((line) => ({ quantity: numberOr(line.quantity), unitCost: numberOr(line.unitCredit), discountPercent: 0, taxRate: line.taxRate ?? 0 })),
    "exclusive",
    numberOr(form.freightAdjustment),
  );

  function batchOptions(line: CreditLineDraft) {
    return [{ value: "", label: "No batch" }, ...line.batches.map((batch: StockBatchOption) => ({ value: batch.id, label: batchLabel(batch, data.batchDateTypes) }))];
  }

  return (
    <>
      <EditorScreen
        title={record ? `Edit draft ${record.number}` : "New supplier credit note"}
        context={form.sourceLabel || "Claim money back from a supplier"}
        backTo={CREDITS}
        backLabel="Credit notes"
        saving={saving}
        saveLabel="Save draft"
        onSubmit={saveDraft}
        wide
      >
        <div className="form">
          <p className="form-section">Credit</p>
          {linked ? (
            <p className="calc-line">
              {data.suppliers.find((entry) => entry.id === form.supplierId)?.name || "Supplier"} ·{" "}
              {data.locations.find((entry) => entry.id === form.locationId)?.name || "Location"}. Both come from {form.sourceLabel}.
            </p>
          ) : null}
          {linked ? null : (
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
                label="Stock held at"
                value={form.locationId}
                error={errors.locationId}
                options={data.locations.map((entry) => ({ value: entry.id, label: entry.name }))}
                onChange={(locationId) => setForm((value) => ({ ...value, locationId, lines: value.lines.map((line) => ({ ...line, areaId: "" })) }))}
              />
            </div>
          )}
          <div className="form-row">
            <TextField label="Credit date" type="date" value={form.creditDate} onChange={(creditDate) => set("creditDate", creditDate)} />
            <SelectField label="Reason" value={form.reason} options={data.creditReasons} onChange={(reason) => set("reason", reason)} />
          </div>
          <div className="form-row">
            <SelectField label="Settlement" value={form.resolution} options={data.creditResolutions} onChange={(resolution) => set("resolution", resolution)} />
            <SelectField label="Return freight" value={form.returnFreight} options={data.returnFreight} onChange={(returnFreight) => set("returnFreight", returnFreight)} />
          </div>
          <div className="form-row">
            <TextField
              label="Supplier credit number"
              placeholder="When the supplier sends it"
              value={form.supplierCreditNumber}
              maxLength={60}
              onChange={(value) => set("supplierCreditNumber", value)}
            />
            <TextField
              label="Supplier invoice number"
              placeholder="Invoice being credited"
              value={form.supplierInvoiceNumber}
              maxLength={60}
              onChange={(value) => set("supplierInvoiceNumber", value)}
            />
          </div>
          <div className="form-row">
            <TextField
              label="Return authorisation"
              placeholder="RA number"
              value={form.returnAuthorisation}
              maxLength={60}
              onChange={(value) => set("returnAuthorisation", value)}
            />
            <SelectField
              label="What happens to the stock"
              value={form.inventoryTreatment}
              options={data.inventoryTreatments}
              onChange={(value) => set("inventoryTreatment", value)}
            />
          </div>
          <p className="calc-line">{treatmentNote(form.inventoryTreatment)}</p>
          <TextAreaField label="Notes" placeholder="Photos taken, who you spoke to" value={form.notes} maxLength={1000} onChange={(value) => set("notes", value)} />

          <p className="form-section">Items</p>
          <p className="calc-line">Quantities are single units. Unit credit is per unit, before tax.</p>
          {errors.lines ? <p className="field-error">{errors.lines}</p> : null}
          {form.lines.map((line) => {
            const moves = stockMovesFor(form.inventoryTreatment, line.disposition, "submit");
            return (
              <div className="line-card" key={line.key}>
                <div className="line-card-head">
                  <p className="form-subhead">
                    {line.sku} · {line.name}
                  </p>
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
                </div>
                <div className="adjust-line">
                  <TextField label="Quantity" type="number" placeholder="0" value={line.quantity} onChange={(quantity) => patchLine(line.key, { quantity })} />
                  <TextField label="Unit credit ex tax" type="number" placeholder="0.00" value={line.unitCredit} onChange={(unitCredit) => patchLine(line.key, { unitCredit })} />
                  <SelectField label="What happens to it" value={line.disposition} options={data.dispositions} onChange={(disposition) => patchLine(line.key, { disposition })} />
                  <SelectField
                    label="Taken from"
                    value={line.fromStatus}
                    options={data.stockStatuses}
                    onChange={(fromStatus) => patchLine(line.key, { fromStatus: fromStatus as StockStatus })}
                  />
                </div>
                <div className="adjust-line">
                  {line.batches.length > 0 ? (
                    <SelectField label="Batch" value={line.batchId} options={batchOptions(line)} onChange={(batchId) => patchLine(line.key, { batchId })} />
                  ) : null}
                  <AreaSelect areas={data.areas} locationId={form.locationId} label="Taken from area" value={line.areaId} onChange={(areaId) => patchLine(line.key, { areaId })} />
                  <SelectField
                    label="Line reason"
                    value={line.lineReason}
                    options={[{ value: "", label: "Same as the credit" }, ...data.creditReasons]}
                    onChange={(lineReason) => patchLine(line.key, { lineReason })}
                  />
                  <TextField label="Supplier SKU" placeholder="Optional" value={line.supplierSku} maxLength={60} onChange={(supplierSku) => patchLine(line.key, { supplierSku })} />
                  <TextField label="Line note" placeholder="Optional" value={line.note} maxLength={300} onChange={(note) => patchLine(line.key, { note })} />
                </div>
                <p className="calc-line">
                  Credit {moneyText(numberOr(line.quantity) * numberOr(line.unitCredit))}
                  {moves ? ` · ${quantityText(numberOr(line.quantity))} ${moves} on submit` : " · stock does not change"}
                </p>
                {errors[`line-${line.key}`] ? <p className="field-error">{errors[`line-${line.key}`]}</p> : null}
              </div>
            );
          })}
          <PurchasingItemSearch supplierId={form.supplierId || null} onPick={addItem} />

          <p className="form-section">Totals</p>
          <TextField
            label="Freight adjustment"
            type="number"
            placeholder="0.00"
            hint="Freight the supplier credits back, before tax."
            value={form.freightAdjustment}
            error={errors.freightAdjustment}
            onChange={(value) => set("freightAdjustment", value)}
          />
          <TotalsList totals={totals} extrasLabel="Freight adjustment" />
          <div className="chip-row">
            <Button variant="primary" loading={saving} onClick={() => setConfirm("submit")}>
              Save and submit to supplier
            </Button>
            {record ? (
              <Button variant="secondary" disabled={saving} onClick={() => setConfirm("cancel")}>
                Cancel credit note
              </Button>
            ) : null}
          </div>
        </div>
      </EditorScreen>
      <ConfirmDialog
        open={confirm === "submit"}
        title="Submit this credit note"
        message={`Submit the claim to the supplier? ${treatmentNote(form.inventoryTreatment)}`}
        confirmLabel="Submit"
        busy={saving}
        onConfirm={() => finish("submit")}
        onClose={() => setConfirm(null)}
      />
      <ConfirmDialog
        open={confirm === "cancel"}
        title="Cancel this credit note"
        message="Cancel this draft? It stays in the list as cancelled."
        confirmLabel="Cancel credit note"
        busy={saving}
        onConfirm={() => finish("cancel")}
        onClose={() => setConfirm(null)}
      />
    </>
  );
}

function CreditView({ credit, data, onChange }: { credit: CreditNote; data: PurchasingFormData; onChange: (credit: CreditNote) => void }) {
  const toast = useToast();
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);

  async function apply() {
    setBusy(true);
    try {
      const result = await runCreditNoteAction(credit.id, "apply");
      onChange(result);
      toast.success(`${result.number} marked as settled.`);
      setConfirming(false);
    } catch (error) {
      toast.error(readApiError(error));
    } finally {
      setBusy(false);
    }
  }

  const applyMoves = credit.lines.some((line) => stockMovesFor(credit.inventoryTreatment, line.disposition, "apply"));
  const units = credit.lines.reduce((sum, line) => sum + line.quantity, 0);
  const showArea = credit.lines.some((line) => line.areaName);

  return (
    <>
      <PageHeading
        backTo={CREDITS}
        backLabel="Credit notes"
        title={`Credit note ${credit.number}`}
        context={`${credit.supplierName} · ${credit.locationName}`}
        action={
          <>
            <PrintButton />
            {credit.status === "submitted" ? (
              <Button variant="primary" onClick={() => setConfirming(true)}>
                Mark as settled
              </Button>
            ) : null}
          </>
        }
      />
      <PrintDocument
        business={data.business}
        title="Supplier credit note"
        number={credit.number}
        status={credit.statusLabel}
        parties={[
          { label: "Supplier", lines: [credit.supplierName, credit.supplierCreditNumber ? `Your credit ${credit.supplierCreditNumber}` : null] },
          { label: "Stock held at", lines: [credit.locationName] },
        ]}
        details={[
          ["Credit date", dateText(credit.creditDate)],
          ["Reason", optionLabel(data.creditReasons, credit.reason)],
          ["Settlement", optionLabel(data.creditResolutions, credit.resolution)],
          ["Return freight", optionLabel(data.returnFreight, credit.returnFreight)],
          ["Return authorisation", credit.returnAuthorisation],
          ["Your invoice", credit.supplierInvoiceNumber],
          ["Purchase order", credit.purchaseOrderNumber],
          ["Delivery", credit.goodsReceiptNumber],
        ]}
        columns={[
          { label: "SKU" },
          { label: "Item" },
          { label: "Batch" },
          ...(showArea ? [{ label: "Area" }] : []),
          { label: "Quantity", end: true },
          { label: "What happens" },
          { label: "Unit credit", end: true },
          { label: "Amount", end: true },
        ]}
        rows={credit.lines.map((line) => [
          line.supplierSku || line.sku,
          `${line.productName}${line.lineReason !== credit.reason ? ` · ${optionLabel(data.creditReasons, line.lineReason)}` : ""}`,
          line.lotCode || "",
          ...(showArea ? [line.areaName || ""] : []),
          quantityText(line.quantity),
          optionLabel(data.dispositions, line.disposition),
          moneyText(line.unitCredit),
          moneyText(line.lineTotal),
        ])}
        summary={totalRows(credit.totals, data.business.currencyCode, "Freight adjustment")}
        notes={credit.notes}
        footer={`Please quote ${credit.number} on your credit note.`}
      />
      <div className="doc-case">
        <p className="calc-line">
          <span className={CREDIT_STATUS[credit.status]}>{credit.statusLabel}</span>{" "}
          {credit.status === "submitted"
            ? "Waiting for the supplier to settle. Mark it as settled when the credit, refund or replacement arrives."
            : credit.status === "applied"
              ? `Settled ${credit.appliedAt ? new Date(credit.appliedAt).toLocaleString() : ""}${credit.appliedByName ? ` by ${credit.appliedByName}` : ""}.`
              : "This credit note was cancelled."}
        </p>
        <section className="metric-grid">
          <MetricCard label="Credit total" value={moneyText(credit.total)} detail="Including tax" />
          <MetricCard label="Items" value={String(credit.lineCount)} detail={`${quantityText(units)} units`} />
          <MetricCard label="Reason" value={optionLabel(data.creditReasons, credit.reason)} detail={optionLabel(data.creditResolutions, credit.resolution)} />
          <MetricCard
            label="Supplier credit"
            value={credit.supplierCreditNumber || "—"}
            detail={credit.returnAuthorisation ? `RA ${credit.returnAuthorisation}` : "No return authorisation"}
          />
        </section>
        <Panel title="Items">
          <div className="table-wrap">
            <table className="record-table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Batch</th>
                  {showArea ? <th>Area</th> : null}
                  <th>Quantity</th>
                  <th>What happens</th>
                  <th>Unit credit</th>
                  <th>Credit</th>
                </tr>
              </thead>
              <tbody>
                {credit.lines.length === 0 ? (
                  <tr>
                    <td className="empty-cell" colSpan={6}>
                      Freight adjustment only.
                    </td>
                  </tr>
                ) : (
                  credit.lines.map((line) => (
                    <tr key={line.id}>
                      <td>
                        <Link to={`/products/${line.productId}/skus/${line.variantId}`} className="cell-strong">
                          {line.sku}
                        </Link>
                        <span className="cell-sub">
                          {line.productName}
                          {line.lineReason !== credit.reason ? ` · ${optionLabel(data.creditReasons, line.lineReason)}` : ""}
                        </span>
                      </td>
                      <td>{line.lotCode || "—"}</td>
                      {showArea ? <td>{line.areaName}</td> : null}
                      <td>{quantityText(line.quantity)}</td>
                      <td>
                        {optionLabel(data.dispositions, line.disposition)}
                        <span className="cell-sub">From {optionLabel(data.stockStatuses, line.fromStatus).toLowerCase()}</span>
                      </td>
                      <td>{moneyText(line.unitCredit)}</td>
                      <td>{moneyText(line.lineTotal)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          <TotalsList totals={credit.totals} extrasLabel="Freight adjustment" />
        </Panel>
        <Panel title="Credit details">
          <dl className="detail-list">
            <dt>Credit date</dt>
            <dd>{dateText(credit.creditDate)}</dd>
            <dt>Stock</dt>
            <dd>{optionLabel(data.inventoryTreatments, credit.inventoryTreatment)}</dd>
            <dt>Return freight</dt>
            <dd>{optionLabel(data.returnFreight, credit.returnFreight)}</dd>
            {credit.supplierInvoiceNumber ? (
              <>
                <dt>Supplier invoice</dt>
                <dd>{credit.supplierInvoiceNumber}</dd>
              </>
            ) : null}
            {credit.purchaseOrderId ? (
              <>
                <dt>Purchase order</dt>
                <dd>
                  <Link to={`${ORDERS}/${credit.purchaseOrderId}`}>{credit.purchaseOrderNumber}</Link>
                </dd>
              </>
            ) : null}
            {credit.goodsReceiptId ? (
              <>
                <dt>Delivery</dt>
                <dd>
                  <Link to={`${RECEIPTS}/${credit.goodsReceiptId}`}>{credit.goodsReceiptNumber}</Link>
                </dd>
              </>
            ) : null}
            {credit.recallId ? (
              <>
                <dt>Recall</dt>
                <dd>
                  <Link to={`/inventory/recalls/${credit.recallId}`}>{credit.recallNumber}</Link>
                </dd>
              </>
            ) : null}
            {credit.notes ? (
              <>
                <dt>Notes</dt>
                <dd>{credit.notes}</dd>
              </>
            ) : null}
            <dt>Raised</dt>
            <dd>
              {new Date(credit.createdAt).toLocaleString()}
              {credit.createdByName ? ` by ${credit.createdByName}` : ""}
            </dd>
          </dl>
        </Panel>
        <HistoryPanel events={credit.events} />
      </div>
      <ConfirmDialog
        open={confirming}
        title="Mark as settled"
        message={applyMoves ? "Mark this credit as settled? Returned and disposed items now leave quarantine and stock." : "Mark this credit as settled? Stock does not change."}
        confirmLabel="Mark as settled"
        busy={busy}
        onConfirm={apply}
        onClose={() => setConfirming(false)}
      />
    </>
  );
}
