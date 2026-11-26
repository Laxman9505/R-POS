import { useEffect, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { EditorScreen } from "../../components/catalogue/EditorScreen";
import { HistoryPanel } from "../../components/catalogue/HistoryPanel";
import { Button, CellInput, CheckboxField, SelectField, TextAreaField, TextField } from "../../components/form-items";
import { ConfirmDialog, PageHeading, Panel, ScreenLoader, Sheet, useToast } from "../../components/ui";
import { readApiError } from "../../helpers/apiError";
import { getPurchasingFormData, primaryLocationId, type PurchasingFormData } from "../../services/formDataApi";
import {
  addSupplierPayment,
  cancelSupplierInvoice,
  createSupplierInvoice,
  deleteSupplierInvoice,
  getSupplierInvoice,
  listGoodsReceipts,
  prepareSupplierInvoice,
  removeSupplierPayment,
  runSupplierInvoiceAction,
  updateSupplierInvoice,
  type GoodsReceiptListItem,
  type SupplierInvoice,
  type SupplierInvoiceLine,
  type SupplierInvoicePrepared,
  type SupplierInvoiceReceipt,
} from "../../services/purchasingApi";
import { TotalsList } from "./bits";
import { badNumber, dateText, documentTotals, INVOICE_STATUS, INVOICES, lineKey, moneyText, numberOr, PAYMENT_STATUS, quantityText, RECEIPTS, today } from "./model";

type LineDraft = {
  key: string;
  kind: "item" | "charge";
  goodsReceiptLineId: string | null;
  goodsReceiptNumber: string | null;
  sku: string | null;
  productName: string | null;
  unitName: string;
  receivedQuantity: number | null;
  receivedUnitCost: number | null;
  chargeType: string;
  allocation: string;
  description: string;
  quantity: string;
  unitCost: string;
  taxPercent: string;
};

type InvoiceForm = {
  supplierId: string;
  locationId: string;
  supplierInvoiceNumber: string;
  invoiceDate: string;
  dueDate: string;
  taxMode: string;
  supplierTotal: string;
  notes: string;
  chargesOnly: boolean;
  receipts: SupplierInvoiceReceipt[];
  lines: LineDraft[];
};

function percent(rate: number) {
  return String(Math.round(rate * 10000) / 100);
}

function draftLine(line: SupplierInvoiceLine): LineDraft {
  return {
    key: lineKey(),
    kind: line.kind,
    goodsReceiptLineId: line.goodsReceiptLineId,
    goodsReceiptNumber: line.goodsReceiptNumber,
    sku: line.sku,
    productName: line.productName,
    unitName: line.unitName,
    receivedQuantity: line.receivedQuantity,
    receivedUnitCost: line.receivedUnitCost,
    chargeType: line.chargeType ?? "freight",
    allocation: line.allocation ?? "value",
    description: line.description ?? "",
    quantity: String(line.quantity),
    unitCost: String(line.unitCost),
    taxPercent: percent(line.taxRate),
  };
}

function blankForm(data: PurchasingFormData): InvoiceForm {
  return {
    supplierId: "",
    locationId: primaryLocationId(data.locations),
    supplierInvoiceNumber: "",
    invoiceDate: today(),
    dueDate: "",
    taxMode: "exclusive",
    supplierTotal: "",
    notes: "",
    chargesOnly: false,
    receipts: [],
    lines: [],
  };
}

function fromPrepared(data: PurchasingFormData, prepared: SupplierInvoicePrepared): InvoiceForm {
  return {
    ...blankForm(data),
    supplierId: prepared.supplierId,
    locationId: prepared.locationId,
    supplierInvoiceNumber: prepared.supplierInvoiceNumber ?? "",
    invoiceDate: prepared.invoiceDate,
    dueDate: prepared.dueDate,
    taxMode: prepared.taxMode,
    receipts: prepared.receipts,
    lines: prepared.lines.map(draftLine),
  };
}

function fromRecord(invoice: SupplierInvoice): InvoiceForm {
  return {
    supplierId: invoice.supplierId,
    locationId: invoice.locationId,
    supplierInvoiceNumber: invoice.supplierInvoiceNumber,
    invoiceDate: invoice.invoiceDate,
    dueDate: invoice.dueDate,
    taxMode: invoice.taxMode,
    supplierTotal: String(invoice.supplierTotal),
    notes: invoice.notes ?? "",
    chargesOnly: invoice.lines.every((line) => line.kind === "charge"),
    receipts: invoice.receipts,
    lines: invoice.lines.map(draftLine),
  };
}

function formTotals(form: InvoiceForm) {
  return documentTotals(
    form.lines.map((line) => ({ quantity: numberOr(line.quantity), unitCost: numberOr(line.unitCost), discountPercent: 0, taxRate: numberOr(line.taxPercent) / 100 })),
    form.taxMode,
    0,
  );
}

export default function InvoiceEditor() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const [params] = useSearchParams();
  const [data, setData] = useState<PurchasingFormData | null>(null);
  const [record, setRecord] = useState<SupplierInvoice | null>(null);
  const [seed, setSeed] = useState<InvoiceForm | null>(null);
  const [editing, setEditing] = useState(false);

  useEffect(() => {
    let live = true;
    (async () => {
      const lookups = await getPurchasingFormData();
      const invoice = id ? await getSupplierInvoice(id) : null;
      const receiptId = params.get("receiptId");
      const form = invoice ? fromRecord(invoice) : receiptId ? fromPrepared(lookups, await prepareSupplierInvoice([receiptId])) : blankForm(lookups);
      return { lookups, invoice, form };
    })()
      .then(({ lookups, invoice, form }) => {
        if (live) {
          setData(lookups);
          setRecord(invoice);
          setSeed(form);
          setEditing(!invoice);
        }
      })
      .catch((error) => {
        if (live) {
          toast.error(readApiError(error));
          navigate(INVOICES);
        }
      });
    return () => {
      live = false;
    };
  }, [id, navigate, params, toast]);

  if (!data || !seed) {
    return <ScreenLoader label="Loading supplier invoice" />;
  }
  if (record && !editing) {
    return (
      <InvoiceView
        invoice={record}
        data={data}
        onChange={(next) => {
          setRecord(next);
          setSeed(fromRecord(next));
        }}
        onEdit={() => setEditing(true)}
      />
    );
  }
  return (
    <InvoiceBuilder
      key={record?.id || "new"}
      data={data}
      record={record}
      seed={seed}
      onSaved={(saved) => {
        setRecord(saved);
        setSeed(fromRecord(saved));
        setEditing(false);
        if (!record) {
          navigate(`${INVOICES}/${saved.id}`, { replace: true });
        }
      }}
    />
  );
}

function InvoiceBuilder({ data, record, seed, onSaved }: { data: PurchasingFormData; record: SupplierInvoice | null; seed: InvoiceForm; onSaved: (invoice: SupplierInvoice) => void }) {
  const toast = useToast();
  const [form, setForm] = useState<InvoiceForm>(seed);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [picking, setPicking] = useState(false);
  const totals = formTotals(form);
  const difference = Math.round((totals.total - numberOr(form.supplierTotal)) * 100) / 100;
  const set = <K extends keyof InvoiceForm>(key: K, value: InvoiceForm[K]) => setForm({ ...form, [key]: value });
  const patch = (key: string, values: Partial<LineDraft>) => set("lines", form.lines.map((line) => (line.key === key ? { ...line, ...values } : line)));
  const items = form.lines.filter((line) => line.kind === "item");
  const charges = form.lines.filter((line) => line.kind === "charge");

  async function addReceipt(receipt: GoodsReceiptListItem) {
    setPicking(false);
    if (form.receipts.some((item) => item.id === receipt.id)) {
      return;
    }
    const link = { id: receipt.id, number: receipt.number, supplierName: receipt.supplierName, receivedAt: receipt.receivedAt };
    if (form.chargesOnly) {
      set("receipts", [...form.receipts, link]);
      return;
    }
    try {
      const prepared = await prepareSupplierInvoice([receipt.id]);
      if (form.supplierId && prepared.supplierId !== form.supplierId) {
        toast.error("That delivery is from another supplier. Tick Charges only to link deliveries from any supplier.");
        return;
      }
      setForm({
        ...form,
        supplierId: prepared.supplierId,
        locationId: form.receipts.length === 0 ? prepared.locationId : form.locationId,
        dueDate: form.dueDate || prepared.dueDate,
        supplierInvoiceNumber: form.supplierInvoiceNumber || prepared.supplierInvoiceNumber || "",
        taxMode: form.receipts.length === 0 ? prepared.taxMode : form.taxMode,
        receipts: [...form.receipts, link],
        lines: [...form.lines, ...prepared.lines.filter((line) => line.kind === "item" || charges.length === 0).map(draftLine)],
      });
    } catch (error) {
      toast.error(readApiError(error));
    }
  }

  function removeReceipt(receiptId: string) {
    const number = form.receipts.find((item) => item.id === receiptId)?.number;
    setForm({ ...form, receipts: form.receipts.filter((item) => item.id !== receiptId), lines: form.lines.filter((line) => line.kind === "charge" || line.goodsReceiptNumber !== number) });
  }

  async function submit() {
    const next: Record<string, string> = {};
    if (!form.supplierId) {
      next.supplierId = "Choose a supplier.";
    }
    if (!form.supplierInvoiceNumber.trim()) {
      next.supplierInvoiceNumber = "Enter the supplier's invoice number.";
    }
    if (!form.invoiceDate) {
      next.invoiceDate = "Enter the invoice date.";
    }
    if (form.dueDate && form.dueDate < form.invoiceDate) {
      next.dueDate = "The due date cannot be before the invoice date.";
    }
    if (badNumber(form.supplierTotal, { allowEmpty: false })) {
      next.supplierTotal = "Enter the total printed on the invoice.";
    }
    if (form.lines.length === 0) {
      next.lines = "Link a delivery or add a charge.";
    }
    if (form.lines.some((line) => !(numberOr(line.quantity) > 0) || badNumber(line.unitCost, { allowEmpty: false }) || badNumber(line.taxPercent, { max: 100, allowEmpty: false }))) {
      next.lines = "Each line needs a quantity above zero, a cost and a tax rate from 0 to 100%.";
    }
    if (charges.some((line) => line.allocation !== "none") && form.receipts.length === 0) {
      next.lines = "Link the deliveries the charges are for, or choose Not added to stock cost.";
    }
    setErrors(next);
    if (Object.keys(next).length > 0) {
      toast.error(Object.values(next)[0]);
      return;
    }
    setSaving(true);
    try {
      const request = {
        supplierId: form.supplierId,
        locationId: form.locationId,
        supplierInvoiceNumber: form.supplierInvoiceNumber.trim(),
        invoiceDate: form.invoiceDate,
        dueDate: form.dueDate || null,
        taxMode: form.taxMode,
        supplierTotal: numberOr(form.supplierTotal),
        notes: form.notes.trim() || null,
        receiptIds: form.receipts.map((item) => item.id),
        lines: form.lines.map((line) => ({
          kind: line.kind,
          goodsReceiptLineId: line.goodsReceiptLineId,
          chargeType: line.kind === "charge" ? line.chargeType : null,
          allocation: line.kind === "charge" ? line.allocation : null,
          description: line.kind === "charge" ? line.description.trim() || null : null,
          quantity: line.kind === "charge" ? 1 : numberOr(line.quantity),
          unitCost: numberOr(line.unitCost),
          taxRate: numberOr(line.taxPercent) / 100,
        })),
      };
      const saved = record ? await updateSupplierInvoice(record.id, request) : await createSupplierInvoice(request);
      toast.success(record ? "Invoice updated." : `Invoice ${saved.number} saved.`);
      onSaved(saved);
    } catch (error) {
      toast.error(readApiError(error));
    } finally {
      setSaving(false);
    }
  }

  return (
    <EditorScreen
      title={record ? `Edit invoice ${record.number}` : "Enter supplier invoice"}
      backTo={record ? `${INVOICES}/${record.id}` : INVOICES}
      backLabel={record ? record.number : "Invoices"}
      saving={saving}
      saveLabel="Save invoice"
      onSubmit={submit}
      wide
    >
      <div className="form">
        <p className="form-section">Invoice</p>
        <div className="form-row">
          <SelectField
            label="Supplier"
            value={form.supplierId}
            placeholder="Choose…"
            options={data.suppliers.map((supplier) => ({ value: supplier.id, label: supplier.name }))}
            error={errors.supplierId}
            onChange={(value) => set("supplierId", value)}
          />
          <TextField label="Supplier's invoice number" value={form.supplierInvoiceNumber} maxLength={60} error={errors.supplierInvoiceNumber} onChange={(value) => set("supplierInvoiceNumber", value)} />
        </div>
        <div className="form-row">
          <TextField label="Invoice date" type="date" value={form.invoiceDate} error={errors.invoiceDate} onChange={(value) => set("invoiceDate", value)} />
          <TextField label="Due date" type="date" value={form.dueDate} hint="Leave empty to use the supplier's payment terms." error={errors.dueDate} onChange={(value) => set("dueDate", value)} />
          <SelectField label="Prices" value={form.taxMode} options={data.taxModes} onChange={(value) => set("taxMode", value)} />
        </div>
        <div className="form-row">
          <SelectField label="Store" value={form.locationId} options={data.locations.map((location) => ({ value: location.id, label: location.name }))} onChange={(value) => set("locationId", value)} />
          <TextField label="Invoice total (as printed)" type="number" inputMode="decimal" value={form.supplierTotal} error={errors.supplierTotal} onChange={(value) => set("supplierTotal", value)} />
        </div>

        <p className="form-section">Deliveries</p>
        <CheckboxField
          label="Charges only (freight forwarder, customs broker)"
          tip="Link deliveries from any supplier so freight or duty lands on those items. No item lines."
          checked={form.chargesOnly}
          onChange={(checked) => setForm({ ...form, chargesOnly: checked, lines: checked ? charges : form.lines })}
        />
        {form.receipts.length > 0 ? (
          <div className="chip-row">
            {form.receipts.map((receipt) => (
              <span key={receipt.id} className="chip">
                {`${receipt.number} · ${receipt.supplierName}`}
                <button type="button" aria-label={`Remove ${receipt.number}`} onClick={() => removeReceipt(receipt.id)}>
                  ×
                </button>
              </span>
            ))}
          </div>
        ) : (
          <p className="calc-line">No deliveries linked yet.</p>
        )}
        <div className="chip-row">
          <Button variant="secondary" onClick={() => setPicking(true)}>
            Link a delivery
          </Button>
        </div>

        {items.length > 0 ? (
          <>
            <p className="form-section">Items</p>
            <div className="table-wrap">
              <table className="record-table">
                <thead>
                  <tr>
                    <th>Item</th>
                    <th>Arrived</th>
                    <th>Invoiced</th>
                    <th>Unit cost</th>
                    <th>Tax %</th>
                    <th>Line</th>
                    <th aria-label="Action" />
                  </tr>
                </thead>
                <tbody>
                  {items.map((line) => (
                    <tr key={line.key}>
                      <td>
                        <span className="cell-strong">{line.productName}</span>
                        <span className="cell-sub">{`${line.sku} · ${line.goodsReceiptNumber}`}</span>
                      </td>
                      <td>
                        {line.receivedQuantity == null ? "—" : `${quantityText(line.receivedQuantity)} ${line.unitName}`}
                        {line.receivedUnitCost != null ? <span className="cell-sub">{`at ${moneyText(line.receivedUnitCost)}`}</span> : null}
                      </td>
                      <td>
                        <CellInput label={`Invoiced quantity of ${line.sku}`} value={line.quantity} onChange={(quantity) => patch(line.key, { quantity })} />
                      </td>
                      <td>
                        <CellInput label={`Unit cost of ${line.sku}`} value={line.unitCost} onChange={(unitCost) => patch(line.key, { unitCost })} />
                      </td>
                      <td>
                        <CellInput label={`Tax rate of ${line.sku}`} value={line.taxPercent} onChange={(taxPercent) => patch(line.key, { taxPercent })} />
                      </td>
                      <td>{moneyText(numberOr(line.quantity) * numberOr(line.unitCost))}</td>
                      <td>
                        <button type="button" className="text-btn" onClick={() => set("lines", form.lines.filter((item) => item.key !== line.key))}>
                          Remove
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        ) : null}

        <p className="form-section">Charges and landed cost</p>
        <p className="calc-line">Freight, duty and fees spread into the cost of the linked deliveries' items when the invoice is approved.</p>
        {charges.length > 0 ? (
          <div className="table-wrap">
            <table className="record-table">
              <thead>
                <tr>
                  <th>Charge</th>
                  <th>Description</th>
                  <th>Amount</th>
                  <th>Tax %</th>
                  <th>Added to stock cost</th>
                  <th aria-label="Action" />
                </tr>
              </thead>
              <tbody>
                {charges.map((line) => (
                  <tr key={line.key}>
                    <td>
                      <select className="field-control" aria-label="Charge type" value={line.chargeType} onChange={(event) => patch(line.key, { chargeType: event.target.value })}>
                        {data.chargeTypes.map((option) => (
                          <option key={option.value} value={option.value}>
                            {option.label}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td>
                      <CellInput label="Charge description" value={line.description} onChange={(description) => patch(line.key, { description })} />
                    </td>
                    <td>
                      <CellInput label="Charge amount" value={line.unitCost} onChange={(unitCost) => patch(line.key, { unitCost })} />
                    </td>
                    <td>
                      <CellInput label="Charge tax rate" value={line.taxPercent} onChange={(taxPercent) => patch(line.key, { taxPercent })} />
                    </td>
                    <td>
                      <select className="field-control" aria-label="How the charge is spread" value={line.allocation} onChange={(event) => patch(line.key, { allocation: event.target.value })}>
                        {data.allocations.map((option) => (
                          <option key={option.value} value={option.value}>
                            {option.label}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td>
                      <button type="button" className="text-btn" onClick={() => set("lines", form.lines.filter((item) => item.key !== line.key))}>
                        Remove
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}
        <div className="chip-row">
          <Button
            variant="secondary"
            onClick={() =>
              set("lines", [
                ...form.lines,
                {
                  key: lineKey(),
                  kind: "charge",
                  goodsReceiptLineId: null,
                  goodsReceiptNumber: null,
                  sku: null,
                  productName: null,
                  unitName: "charge",
                  receivedQuantity: null,
                  receivedUnitCost: null,
                  chargeType: "freight",
                  allocation: "value",
                  description: "",
                  quantity: "1",
                  unitCost: "",
                  taxPercent: "10",
                },
              ])
            }
          >
            Add a charge
          </Button>
        </div>

        <p className="form-section">Totals</p>
        <TotalsList totals={totals} />
        {form.supplierTotal.trim() ? (
          <p className={Math.abs(difference) > data.settings.totalTolerance ? "notice-row" : "calc-line"}>
            {Math.abs(difference) > data.settings.totalTolerance
              ? `The lines add up to ${moneyText(totals.total)}, ${moneyText(Math.abs(difference))} ${difference > 0 ? "more" : "less"} than the printed total.`
              : "The lines match the printed total."}
          </p>
        ) : null}
        <TextAreaField label="Notes" rows={2} value={form.notes} maxLength={1000} hint="Optional." onChange={(value) => set("notes", value)} />
      </div>
      <DeliveryPicker open={picking} supplierId={form.chargesOnly ? "" : form.supplierId} onClose={() => setPicking(false)} onPick={addReceipt} />
    </EditorScreen>
  );
}

function DeliveryPicker({ open, supplierId, onClose, onPick }: { open: boolean; supplierId: string; onClose: () => void; onPick: (receipt: GoodsReceiptListItem) => void }) {
  const toast = useToast();
  const [search, setSearch] = useState("");
  const [rows, setRows] = useState<GoodsReceiptListItem[]>([]);

  useEffect(() => {
    if (!open) {
      return;
    }
    let live = true;
    const timer = window.setTimeout(() => {
      listGoodsReceipts({ page: 1, pageSize: 20, searchKeywords: search.trim(), sort: "", status: "posted", supplierId: supplierId || undefined })
        .then((result) => {
          if (live) {
            setRows(result.data);
          }
        })
        .catch((error) => toast.error(readApiError(error)));
    }, 250);
    return () => {
      live = false;
      window.clearTimeout(timer);
    };
  }, [open, search, supplierId, toast]);

  return (
    <Sheet
      open={open}
      title="Link a delivery"
      description={supplierId ? "Received deliveries from this supplier." : "Received deliveries from any supplier."}
      onClose={onClose}
      footer={
        <Button variant="secondary" onClick={onClose}>
          Close
        </Button>
      }
    >
      <div className="form">
        <TextField label="Search" placeholder="Delivery, order or supplier reference" value={search} onChange={setSearch} />
        <ul className="target-list">
          {rows.length === 0 ? <li className="calc-line">No received deliveries found.</li> : null}
          {rows.map((row) => (
            <li key={row.id} className="line-card">
              <div className="line-card-head">
                <span>
                  <span className="cell-strong">{row.number}</span>
                  <span className="cell-sub">{[row.supplierName, row.purchaseOrderNumber, row.supplierReference, dateText(row.receivedAt)].filter(Boolean).join(" · ")}</span>
                </span>
                <button type="button" className="text-btn" onClick={() => onPick(row)}>
                  Link
                </button>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </Sheet>
  );
}

function InvoiceView({ invoice, data, onChange, onEdit }: { invoice: SupplierInvoice; data: PurchasingFormData; onChange: (invoice: SupplierInvoice) => void; onEdit: () => void }) {
  const navigate = useNavigate();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState<"approve" | "delete" | "cancel" | null>(null);
  const [reason, setReason] = useState("");
  const [paying, setPaying] = useState(false);
  const [payment, setPayment] = useState({ paidOn: today(), amount: "", method: "bank_transfer", reference: "", note: "" });
  const editable = invoice.status === "draft" || invoice.status === "awaiting_approval";
  const items = invoice.lines.filter((line) => line.kind === "item");
  const charges = invoice.lines.filter((line) => line.kind === "charge");
  const canApprove = editable && (!invoice.needsApprover || data.canApprove);

  async function act(work: () => Promise<SupplierInvoice>, message: string) {
    setConfirm(null);
    setBusy(true);
    try {
      onChange(await work());
      toast.success(message);
    } catch (error) {
      toast.error(readApiError(error));
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    setConfirm(null);
    setBusy(true);
    try {
      await deleteSupplierInvoice(invoice.id);
      toast.success("Draft invoice deleted.");
      navigate(INVOICES);
    } catch (error) {
      toast.error(readApiError(error));
      setBusy(false);
    }
  }

  async function pay() {
    const amount = numberOr(payment.amount);
    if (!(amount > 0) || amount > invoice.owed) {
      toast.error(`Enter an amount up to ${moneyText(invoice.owed)}.`);
      return;
    }
    setPaying(false);
    await act(
      () => addSupplierPayment(invoice.id, { paidOn: payment.paidOn, amount, method: payment.method, reference: payment.reference.trim() || null, note: payment.note.trim() || null }),
      "Payment recorded.",
    );
  }

  return (
    <>
      <PageHeading
        backTo={INVOICES}
        backLabel="Invoices"
        title={`Invoice ${invoice.number}`}
        context={`${invoice.supplierName} · ${invoice.supplierInvoiceNumber}`}
        action={
          <>
            {editable ? (
              <Button variant="secondary" disabled={busy} onClick={onEdit}>
                Edit
              </Button>
            ) : null}
            {invoice.status === "draft" ? (
              <Button variant="secondary" disabled={busy} onClick={() => setConfirm("delete")}>
                Delete
              </Button>
            ) : null}
            {editable ? (
              <Button variant="secondary" disabled={busy} onClick={() => setConfirm("cancel")}>
                Cancel invoice
              </Button>
            ) : null}
            {invoice.status === "draft" ? (
              <Button variant="secondary" loading={busy} onClick={() => act(() => runSupplierInvoiceAction(invoice.id, "submit"), `${invoice.number} sent for approval.`)}>
                Submit for approval
              </Button>
            ) : null}
            {canApprove ? (
              <Button variant="primary" loading={busy} onClick={() => setConfirm("approve")}>
                Approve
              </Button>
            ) : null}
            {invoice.status === "approved" && invoice.owed > 0 && data.canApprove ? (
              <Button
                variant="primary"
                onClick={() => {
                  setPayment({ paidOn: today(), amount: String(invoice.owed), method: "bank_transfer", reference: "", note: "" });
                  setPaying(true);
                }}
              >
                Record payment
              </Button>
            ) : null}
          </>
        }
      />
      <div className="doc-case">
        <Panel title="Invoice" action={<span className={INVOICE_STATUS[invoice.status]}>{invoice.statusLabel}</span>}>
          <dl className="detail-list">
            <dt>Supplier</dt>
            <dd>{`${invoice.supplierName} · invoice ${invoice.supplierInvoiceNumber}`}</dd>
            <dt>Dates</dt>
            <dd>{`Invoiced ${dateText(invoice.invoiceDate)} · due ${dateText(invoice.dueDate)}`}</dd>
            <dt>Store</dt>
            <dd>{invoice.locationName}</dd>
            {invoice.purchaseOrderNumber ? (
              <>
                <dt>Purchase order</dt>
                <dd>
                  <Link to={`/suppliers/orders/${invoice.purchaseOrderId}`}>{invoice.purchaseOrderNumber}</Link>
                </dd>
              </>
            ) : null}
            <dt>Deliveries</dt>
            <dd>
              {invoice.receipts.length === 0
                ? "None linked"
                : invoice.receipts.map((receipt, index) => (
                    <span key={receipt.id}>
                      {index > 0 ? ", " : ""}
                      <Link to={`${RECEIPTS}/${receipt.id}`}>{receipt.number}</Link>
                    </span>
                  ))}
            </dd>
            {invoice.status === "approved" ? (
              <>
                <dt>Payment</dt>
                <dd>
                  <span className={PAYMENT_STATUS[invoice.paymentStatus]}>{invoice.paymentStatusLabel}</span>
                  {` ${moneyText(invoice.paid)} paid · ${moneyText(invoice.owed)} owed`}
                </dd>
                <dt>Approved</dt>
                <dd>{`${dateText(invoice.approvedAt)}${invoice.approvedByName ? ` by ${invoice.approvedByName}` : ""}`}</dd>
              </>
            ) : null}
          </dl>
          {invoice.notes ? <p className="calc-line">{invoice.notes}</p> : null}
        </Panel>
        {invoice.status !== "cancelled" ? (
          <Panel title="Match" action={<span className={invoice.matched ? "pill" : "pill pill-warn"}>{invoice.matched ? "Matched" : "Variance"}</span>}>
            {invoice.matched ? (
              <p className="calc-line">Purchase order, delivery and invoice agree.</p>
            ) : (
              <ul className="offer-problems">
                {invoice.problems.map((problem) => (
                  <li key={problem}>{problem}</li>
                ))}
              </ul>
            )}
            {editable ? (
              <p className="calc-line">
                {`Approving ${invoice.stockCostChange === 0 ? "does not change stock cost" : `adds ${moneyText(invoice.stockCostChange)} to stock cost (price differences and charges)`}.`}
                {invoice.needsApprover && !data.canApprove ? " Someone who can approve purchasing must approve this invoice." : ""}
              </p>
            ) : null}
          </Panel>
        ) : null}
        {items.length > 0 ? (
          <Panel title="Items">
            <div className="table-wrap">
              <table className="record-table">
                <thead>
                  <tr>
                    <th>Item</th>
                    <th>Arrived</th>
                    <th>Invoiced</th>
                    <th>Unit cost</th>
                    <th>Line total</th>
                    <th>Match</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((line) => (
                    <tr key={line.id}>
                      <td>
                        <span className="cell-strong">{line.productName}</span>
                        <span className="cell-sub">{`${line.sku} · ${line.goodsReceiptNumber ?? ""}`}</span>
                      </td>
                      <td>{line.receivedQuantity == null ? "—" : `${quantityText(line.receivedQuantity)} ${line.unitName}`}</td>
                      <td>{`${quantityText(line.quantity)} ${line.unitName}`}</td>
                      <td>
                        {moneyText(line.unitCost)}
                        {line.receivedUnitCost != null ? <span className="cell-sub">{`delivery ${moneyText(line.receivedUnitCost)}${line.orderedUnitCost != null ? ` · order ${moneyText(line.orderedUnitCost)}` : ""}`}</span> : null}
                      </td>
                      <td>{moneyText(line.lineTotal ?? 0)}</td>
                      <td>{line.matched ? <span className="pill">Matched</span> : <span className="cell-sub">{line.problems?.join(" ")}</span>}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>
        ) : null}
        {charges.length > 0 ? (
          <Panel title="Charges">
            <div className="table-wrap">
              <table className="record-table">
                <thead>
                  <tr>
                    <th>Charge</th>
                    <th>Amount</th>
                    <th>Line total</th>
                    <th>Stock cost</th>
                  </tr>
                </thead>
                <tbody>
                  {charges.map((line) => (
                    <tr key={line.id}>
                      <td>
                        <span className="cell-strong">{line.chargeTypeLabel}</span>
                        {line.description ? <span className="cell-sub">{line.description}</span> : null}
                      </td>
                      <td>{moneyText(line.unitCost)}</td>
                      <td>{moneyText(line.lineTotal ?? 0)}</td>
                      <td>{line.allocationLabel}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>
        ) : null}
        <Panel title="Totals">
          <TotalsList totals={invoice.totals} />
          <p className={Math.abs(invoice.totalDifference) > data.settings.totalTolerance ? "notice-row" : "calc-line"}>{`Printed total ${moneyText(invoice.supplierTotal)}${Math.abs(invoice.totalDifference) >= 0.01 ? ` · difference ${moneyText(invoice.totalDifference)}` : ""}`}</p>
        </Panel>
        {invoice.allocations.length > 0 ? (
          <Panel title="Landed cost" note="What approving this invoice added to each item's average cost. A share for stock already sold is not added.">
            <div className="table-wrap">
              <table className="record-table">
                <thead>
                  <tr>
                    <th>Item</th>
                    <th>From</th>
                    <th>Amount</th>
                    <th>Added to stock</th>
                    <th>Average cost</th>
                  </tr>
                </thead>
                <tbody>
                  {invoice.allocations.map((allocation) => (
                    <tr key={allocation.id}>
                      <td>
                        <span className="cell-strong">{allocation.productName}</span>
                        <span className="cell-sub">{`${allocation.sku} · ${allocation.goodsReceiptNumber}`}</span>
                      </td>
                      <td>{allocation.kindLabel}</td>
                      <td>{moneyText(allocation.amount)}</td>
                      <td>
                        {moneyText(allocation.appliedAmount)}
                        <span className="cell-sub">{`${quantityText(allocation.heldQuantity)} of ${quantityText(allocation.receivedQuantity)} still held`}</span>
                      </td>
                      <td>{`${moneyText(allocation.averageCostBefore)} → ${moneyText(allocation.averageCostAfter)}`}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>
        ) : null}
        {invoice.status === "approved" ? (
          <Panel title="Payments">
            {invoice.payments.length === 0 ? (
              <p className="calc-line">No payments recorded yet.</p>
            ) : (
              <div className="table-wrap">
                <table className="record-table">
                  <thead>
                    <tr>
                      <th>Paid on</th>
                      <th>Amount</th>
                      <th>Method</th>
                      <th>Recorded by</th>
                      <th aria-label="Action" />
                    </tr>
                  </thead>
                  <tbody>
                    {invoice.payments.map((row) => (
                      <tr key={row.id}>
                        <td>{dateText(row.paidOn)}</td>
                        <td className="cell-strong">{moneyText(row.amount)}</td>
                        <td>
                          {row.methodLabel}
                          {row.reference ? <span className="cell-sub">{row.reference}</span> : null}
                        </td>
                        <td>{row.createdByName ?? "—"}</td>
                        <td>
                          {data.canApprove ? (
                            <button type="button" className="text-btn" disabled={busy} onClick={() => act(() => removeSupplierPayment(invoice.id, row.id), "Payment removed.")}>
                              Remove
                            </button>
                          ) : null}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Panel>
        ) : null}
        <HistoryPanel events={invoice.events} />
      </div>
      <ConfirmDialog
        open={confirm === "approve"}
        title="Approve invoice"
        message={`${invoice.matched ? "The invoice matches." : "Accept the differences shown."} ${invoice.stockCostChange === 0 ? "" : `${moneyText(invoice.stockCostChange)} goes into stock cost. `}The invoice becomes payable.`}
        confirmLabel="Approve"
        busy={busy}
        onConfirm={() => act(() => runSupplierInvoiceAction(invoice.id, "approve"), `${invoice.number} approved.`)}
        onClose={() => setConfirm(null)}
      />
      <ConfirmDialog open={confirm === "delete"} title="Delete draft" message={`Delete ${invoice.number}? This cannot be undone.`} confirmLabel="Delete" busy={busy} onConfirm={remove} onClose={() => setConfirm(null)} />
      <Sheet
        open={confirm === "cancel"}
        title="Cancel invoice"
        description="The invoice stays on record as cancelled. Nothing was added to stock cost."
        onClose={() => setConfirm(null)}
        footer={
          <>
            <Button variant="secondary" onClick={() => setConfirm(null)}>
              Close
            </Button>
            <Button
              variant="primary"
              loading={busy}
              onClick={() => {
                if (!reason.trim()) {
                  toast.error("Enter why the invoice is cancelled.");
                  return;
                }
                void act(() => cancelSupplierInvoice(invoice.id, reason.trim()), `${invoice.number} cancelled.`);
              }}
            >
              Cancel invoice
            </Button>
          </>
        }
      >
        <div className="form">
          <TextField label="Reason" value={reason} maxLength={200} onChange={setReason} />
        </div>
      </Sheet>
      <Sheet
        open={paying}
        title="Record payment"
        description={`${moneyText(invoice.owed)} owed to ${invoice.supplierName}.`}
        onClose={() => setPaying(false)}
        footer={
          <>
            <Button variant="secondary" onClick={() => setPaying(false)}>
              Close
            </Button>
            <Button variant="primary" loading={busy} onClick={pay}>
              Record payment
            </Button>
          </>
        }
      >
        <div className="form">
          <div className="form-row">
            <TextField label="Paid on" type="date" value={payment.paidOn} onChange={(paidOn) => setPayment({ ...payment, paidOn })} />
            <TextField label="Amount" type="number" inputMode="decimal" value={payment.amount} onChange={(amount) => setPayment({ ...payment, amount })} />
          </div>
          <div className="form-row">
            <SelectField label="Method" value={payment.method} options={data.paymentMethods} onChange={(method) => setPayment({ ...payment, method })} />
            <TextField label="Reference" value={payment.reference} maxLength={100} onChange={(reference) => setPayment({ ...payment, reference })} />
          </div>
          <TextAreaField label="Note" rows={2} value={payment.note} maxLength={500} hint="Optional." onChange={(note) => setPayment({ ...payment, note })} />
        </div>
      </Sheet>
    </>
  );
}
