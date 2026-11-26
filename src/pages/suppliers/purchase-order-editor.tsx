import { useEffect, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { EditorScreen } from "../../components/catalogue/EditorScreen";
import { Button, SelectField, TextAreaField, TextField } from "../../components/form-items";
import { ConfirmDialog, ScreenLoader, useToast } from "../../components/ui";
import { readApiError } from "../../helpers/apiError";
import { getPurchasingFormData, type PurchasingFormData } from "../../services/formDataApi";
import {
  createPurchaseOrder,
  deletePurchaseOrder,
  getPurchaseOrder,
  runPurchaseOrderAction,
  searchPurchasingItems,
  updatePurchaseOrder,
  type PurchaseOrder,
  type PurchaseOrderSave,
  type PurchasingItem,
} from "../../services/purchasingApi";
import { PurchasingItemSearch, TotalsList } from "./bits";
import { badNumber, blank, costForUnit, dateInput, documentTotals, lineNet, moneyText, numberOr, type OrderLineDraft, orderLineFromItem, orderLineFromRecord, ORDERS, quantityText, shipToDefault, today } from "./model";
import { PurchaseOrderCase } from "./PurchaseOrderCase";

type OrderForm = {
  supplierId: string;
  locationId: string;
  purchasingCompanyId: string;
  orderType: string;
  costCentre: string;
  supplierReference: string;
  orderDate: string;
  expectedDate: string;
  deliveryMethod: string;
  deliveryAddress: string;
  instructions: string;
  paymentTerms: string;
  taxMode: string;
  freightAmount: string;
  otherCostAmount: string;
  lines: OrderLineDraft[];
};

export default function PurchaseOrderEditor() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const [params] = useSearchParams();
  const [data, setData] = useState<PurchasingFormData | null>(null);
  const [record, setRecord] = useState<PurchaseOrder | null>(null);
  const [items, setItems] = useState<PurchasingItem[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let live = true;
    setReady(false);
    Promise.all([getPurchasingFormData(), id ? getPurchaseOrder(id) : Promise.resolve(null)])
      .then(async ([lookups, order]) => {
        const variantIds = order
          ? order.status === "draft"
            ? [...new Set(order.lines.map((line) => line.variantId))]
            : []
          : [params.get("variantId")].filter((x): x is string => Boolean(x));
        const supplierId = order?.supplierId || params.get("supplierId");
        const found = await Promise.all(variantIds.map((variantId) => searchPurchasingItems(supplierId, "", variantId)));
        if (!live) {
          return;
        }
        setItems(found.flat());
        setData(lookups);
        setRecord(order);
        setReady(true);
      })
      .catch((error) => {
        if (live) {
          toast.error(readApiError(error));
          navigate(ORDERS);
        }
      });
    return () => {
      live = false;
    };
  }, [id, navigate, params, toast]);

  if (!ready || !data) {
    return <ScreenLoader label="Loading purchase order" />;
  }
  if (record && record.status !== "draft") {
    return <PurchaseOrderCase order={record} data={data} onChange={setRecord} />;
  }
  return <OrderBuilder key={record?.id || "new"} data={data} record={record} items={items} onSaved={setRecord} />;
}

function addDays(date: string, days: number | null) {
  if (!date || !days) {
    return "";
  }
  const next = new Date(`${date}T00:00:00`);
  next.setDate(next.getDate() + days);
  return next.toISOString().slice(0, 10);
}

function emptyOrder(data: PurchasingFormData, supplierId: string, items: PurchasingItem[]): OrderForm {
  const supplier = data.suppliers.find((entry) => entry.id === supplierId);
  const location = shipToDefault(data.locations);
  const orderDate = today();
  return {
    supplierId: supplier?.id || "",
    locationId: location?.id || "",
    purchasingCompanyId: "",
    orderType: data.orderTypes[0]?.value || "",
    costCentre: "",
    supplierReference: "",
    orderDate,
    expectedDate: addDays(orderDate, supplier?.leadTimeDays ?? null),
    deliveryMethod: data.deliveryMethods[0]?.value || "",
    deliveryAddress: "",
    instructions: "",
    paymentTerms: supplier?.paymentTerms || "",
    taxMode: "exclusive",
    freightAmount: "",
    otherCostAmount: "",
    lines: items.map(orderLineFromItem),
  };
}

function fromRecord(record: PurchaseOrder, items: PurchasingItem[]): OrderForm {
  return {
    supplierId: record.supplierId,
    locationId: record.locationId,
    purchasingCompanyId: record.purchasingCompanyId || "",
    orderType: record.orderType,
    costCentre: record.costCentre || "",
    supplierReference: record.supplierReference || "",
    orderDate: dateInput(record.orderDate),
    expectedDate: dateInput(record.expectedDate),
    deliveryMethod: record.deliveryMethod,
    deliveryAddress: record.deliveryAddress || "",
    instructions: record.instructions || "",
    paymentTerms: record.paymentTerms || "",
    taxMode: record.taxMode,
    freightAmount: record.freightAmount ? String(record.freightAmount) : "",
    otherCostAmount: record.otherCostAmount ? String(record.otherCostAmount) : "",
    lines: record.lines.map((line) =>
      orderLineFromRecord(
        line,
        items.find((item) => item.variantId === line.variantId),
      ),
    ),
  };
}

function buildOrder(form: OrderForm) {
  const errors: Record<string, string> = {};
  if (!form.supplierId) {
    errors.supplierId = "Choose a supplier.";
  }
  if (!form.locationId) {
    errors.locationId = "Choose the location that receives the stock.";
  }
  if (!form.orderDate) {
    errors.orderDate = "Enter the order date.";
  }
  if (form.expectedDate && form.orderDate && form.expectedDate < form.orderDate) {
    errors.expectedDate = "The expected date cannot be before the order date.";
  }
  if (badNumber(form.freightAmount)) {
    errors.freightAmount = "Freight cannot be negative.";
  }
  if (badNumber(form.otherCostAmount)) {
    errors.otherCostAmount = "Other costs cannot be negative.";
  }
  if (form.lines.length === 0) {
    errors.lines = "Add at least one item.";
  }
  form.lines.forEach((line, index) => {
    const label = `Line ${index + 1}`;
    if (badNumber(line.quantity, { allowEmpty: false }) || Number(line.quantity) <= 0) {
      errors[`line-${line.key}`] = `${label}: quantity must be greater than zero.`;
    } else if (badNumber(line.unitCost, { allowEmpty: false })) {
      errors[`line-${line.key}`] = `${label}: enter a unit cost of zero or more.`;
    } else if (badNumber(line.discountPercent, { max: 100 })) {
      errors[`line-${line.key}`] = `${label}: discount must be between 0 and 100 percent.`;
    }
  });
  const request: PurchaseOrderSave = {
    supplierId: form.supplierId,
    locationId: form.locationId,
    purchasingCompanyId: form.purchasingCompanyId || null,
    orderType: form.orderType,
    costCentre: blank(form.costCentre),
    supplierReference: blank(form.supplierReference),
    orderDate: form.orderDate,
    expectedDate: form.expectedDate || null,
    deliveryMethod: form.deliveryMethod,
    deliveryAddress: blank(form.deliveryAddress),
    instructions: blank(form.instructions),
    paymentTerms: form.paymentTerms || null,
    taxMode: form.taxMode,
    freightAmount: numberOr(form.freightAmount),
    otherCostAmount: numberOr(form.otherCostAmount),
    lines: form.lines.map((line) => ({
      variantId: line.variantId,
      supplierSku: blank(line.supplierSku),
      barcode: blank(line.barcode),
      unitName: line.unitName,
      quantity: Number(line.quantity),
      unitCost: Number(line.unitCost),
      discountPercent: numberOr(line.discountPercent),
      instructions: blank(line.instructions),
    })),
  };
  return { errors, request };
}

function lineWarning(line: OrderLineDraft) {
  const quantity = numberOr(line.quantity);
  if (!quantity) {
    return "";
  }
  if (line.minimumOrderQuantity && quantity < line.minimumOrderQuantity) {
    return `The supplier's minimum order is ${quantityText(line.minimumOrderQuantity)}.`;
  }
  if (line.orderMultiple && Math.abs(quantity / line.orderMultiple - Math.round(quantity / line.orderMultiple)) > 0.0001) {
    return `The supplier sells this in multiples of ${quantityText(line.orderMultiple)}.`;
  }
  return "";
}

function OrderBuilder({
  data,
  record,
  items,
  onSaved,
}: {
  data: PurchasingFormData;
  record: PurchaseOrder | null;
  items: PurchasingItem[];
  onSaved: (order: PurchaseOrder) => void;
}) {
  const navigate = useNavigate();
  const toast = useToast();
  const [params] = useSearchParams();
  const [form, setForm] = useState<OrderForm>(() => (record ? fromRecord(record, items) : emptyOrder(data, params.get("supplierId") || "", items)));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  function set<K extends keyof OrderForm>(key: K, value: OrderForm[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function patchLine(key: string, values: Partial<OrderLineDraft>) {
    setForm((current) => ({ ...current, lines: current.lines.map((line) => (line.key === key ? { ...line, ...values } : line)) }));
  }

  function chooseSupplier(supplierId: string) {
    const supplier = data.suppliers.find((entry) => entry.id === supplierId);
    setForm((current) => ({
      ...current,
      supplierId,
      paymentTerms: supplier?.paymentTerms || current.paymentTerms,
      expectedDate: supplier?.leadTimeDays ? addDays(current.orderDate, supplier.leadTimeDays) : current.expectedDate,
    }));
  }

  function chooseUnit(line: OrderLineDraft, unitName: string) {
    const unit = line.units.find((entry) => entry.name === unitName);
    const previous = line.units.find((entry) => entry.name === line.unitName);
    const barcode = !line.barcode || line.barcode === (previous?.barcode || "") ? unit?.barcode || "" : line.barcode;
    patchLine(line.key, { unitName, barcode, unitCost: costForUnit(line.units, line.unitName, unit?.name || unitName, line.unitCost) });
  }

  async function save() {
    const built = buildOrder(form);
    setErrors(built.errors);
    if (Object.keys(built.errors).length > 0) {
      toast.error(Object.values(built.errors)[0]);
      return null;
    }
    setSaving(true);
    try {
      return record ? await updatePurchaseOrder(record.id, built.request) : await createPurchaseOrder(built.request);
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
      navigate(`${ORDERS}/${saved.id}`, { replace: true });
      if (record) {
        onSaved(saved);
      }
    }
  }

  async function submit() {
    const saved = await save();
    if (!saved) {
      return;
    }
    setSaving(true);
    let current = saved;
    try {
      current = await runPurchaseOrderAction(saved.id, "submit");
      toast.success(current.status === "approved" ? `${current.number} is approved and ready to send.` : `${current.number} is waiting for approval.`);
    } catch (error) {
      toast.error(readApiError(error));
    } finally {
      setSaving(false);
    }
    navigate(`${ORDERS}/${current.id}`, { replace: true });
    onSaved(current);
  }

  async function remove() {
    if (!record) {
      return;
    }
    try {
      await deletePurchaseOrder(record.id);
      toast.success("Draft purchase order deleted.");
      navigate(ORDERS);
    } catch (error) {
      toast.error(readApiError(error));
    }
  }

  const supplier = data.suppliers.find((entry) => entry.id === form.supplierId);
  const blocked = data.locations.filter((location) => location.headOfficeSupplyOnly);
  const location = data.locations.find((entry) => entry.id === form.locationId);
  const totals = documentTotals(
    form.lines.map((line) => ({ quantity: numberOr(line.quantity), unitCost: numberOr(line.unitCost), discountPercent: numberOr(line.discountPercent), taxRate: line.taxRate })),
    form.taxMode,
    numberOr(form.freightAmount) + numberOr(form.otherCostAmount),
  );
  const belowMinimum = supplier?.minimumOrderValue && totals.subtotal < supplier.minimumOrderValue;
  const willApprove = !data.settings.approvalRequired || (data.settings.approvalThreshold != null && totals.total < data.settings.approvalThreshold);

  return (
    <>
      <EditorScreen
        title={record ? `Edit draft ${record.number}` : "New purchase order"}
        context={record ? "Draft · not yet submitted" : `Prices in ${data.currencyCode}`}
        backTo={ORDERS}
        backLabel="Purchase orders"
        saving={saving}
        saveLabel="Save draft"
        onSubmit={saveDraft}
        onDelete={record ? () => setConfirmDelete(true) : undefined}
        wide
      >
        <div className="form">
          <p className="form-section">Order</p>
          <div className="form-row">
            <SelectField
              label="Supplier"
              placeholder="Choose a supplier"
              value={form.supplierId}
              error={errors.supplierId}
              options={data.suppliers.map((entry) => ({ value: entry.id, label: entry.name }))}
              onChange={chooseSupplier}
            />
            <SelectField
              label="Deliver to"
              placeholder="Choose a location"
              value={form.locationId}
              error={errors.locationId}
              options={data.locations.filter((entry) => !entry.headOfficeSupplyOnly).map((entry) => ({ value: entry.id, label: entry.name }))}
              onChange={(locationId) => set("locationId", locationId)}
            />
          </div>
          {blocked.length > 0 ? (
            <p className="calc-line">{blocked.map((entry) => entry.name).join(", ")} only take stock from head office, so they cannot be chosen here.</p>
          ) : null}
          <div className="form-row">
            <SelectField label="Order type" value={form.orderType} options={data.orderTypes} onChange={(orderType) => set("orderType", orderType)} />
            <SelectField label="Prices" value={form.taxMode} options={data.taxModes} onChange={(taxMode) => set("taxMode", taxMode)} />
          </div>
          <div className="form-row">
            <TextField label="Order date" type="date" value={form.orderDate} error={errors.orderDate} onChange={(orderDate) => set("orderDate", orderDate)} />
            <TextField
              label="Expected delivery"
              type="date"
              value={form.expectedDate}
              hint={supplier?.leadTimeDays ? `Lead time ${supplier.leadTimeDays} days.` : undefined}
              error={errors.expectedDate}
              onChange={(expectedDate) => set("expectedDate", expectedDate)}
            />
          </div>
          <div className="form-row">
            <SelectField
              label="Payment terms"
              placeholder="Supplier's terms"
              value={form.paymentTerms}
              options={data.paymentTerms}
              onChange={(paymentTerms) => set("paymentTerms", paymentTerms)}
            />
            <TextField
              label="Supplier reference"
              placeholder="Quote or reference"
              value={form.supplierReference}
              maxLength={60}
              onChange={(value) => set("supplierReference", value)}
            />
          </div>
          <div className="form-row">
            <TextField label="Cost centre" placeholder="Optional" value={form.costCentre} maxLength={60} onChange={(value) => set("costCentre", value)} />
            {data.companies.length > 0 ? (
              <SelectField
                label="Purchasing company"
                placeholder="The business"
                value={form.purchasingCompanyId}
                options={[{ value: "", label: "The business" }, ...data.companies.map((entry) => ({ value: entry.id, label: entry.name }))]}
                onChange={(value) => set("purchasingCompanyId", value)}
              />
            ) : null}
          </div>

          <p className="form-section">Delivery</p>
          <div className="form-row">
            <SelectField label="Delivery method" value={form.deliveryMethod} options={data.deliveryMethods} onChange={(value) => set("deliveryMethod", value)} />
            <TextField
              label="Delivery address"
              placeholder={location?.address || "Location address"}
              hint="Leave empty to use the location's address."
              value={form.deliveryAddress}
              maxLength={300}
              onChange={(value) => set("deliveryAddress", value)}
            />
          </div>
          <TextAreaField
            label="Instructions to the supplier"
            placeholder="Delivery window, dock, packing"
            value={form.instructions}
            maxLength={1000}
            onChange={(value) => set("instructions", value)}
          />

          <p className="form-section">Items</p>
          {errors.lines ? <p className="field-error">{errors.lines}</p> : null}
          {form.lines.map((line) => {
            const warning = lineWarning(line);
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
                  <SelectField
                    label="Unit"
                    value={line.unitName}
                    options={line.units.map((unit) => ({ value: unit.name, label: unit.baseQuantity === 1 ? unit.name : `${unit.name} (${quantityText(unit.baseQuantity)})` }))}
                    onChange={(unitName) => chooseUnit(line, unitName)}
                  />
                  <TextField label="Quantity" type="number" placeholder="0" value={line.quantity} onChange={(quantity) => patchLine(line.key, { quantity })} />
                  <TextField
                    label={form.taxMode === "inclusive" ? "Unit cost inc tax" : "Unit cost ex tax"}
                    type="number"
                    placeholder="0.00"
                    value={line.unitCost}
                    onChange={(unitCost) => patchLine(line.key, { unitCost })}
                  />
                  <TextField
                    label="Discount %"
                    type="number"
                    placeholder="0"
                    value={line.discountPercent}
                    onChange={(discountPercent) => patchLine(line.key, { discountPercent })}
                  />
                </div>
                <div className="adjust-line">
                  <TextField label="Barcode / GTIN" placeholder="Scanned at receipt" value={line.barcode} maxLength={60} onChange={(barcode) => patchLine(line.key, { barcode })} />
                  <TextField label="Supplier SKU" placeholder="Optional" value={line.supplierSku} maxLength={60} onChange={(supplierSku) => patchLine(line.key, { supplierSku })} />
                  <TextField
                    label="Line note"
                    placeholder="Optional"
                    value={line.instructions}
                    maxLength={300}
                    onChange={(instructions) => patchLine(line.key, { instructions })}
                  />
                </div>
                <p className="calc-line">
                  Line total {moneyText(lineNet(numberOr(line.quantity), numberOr(line.unitCost), numberOr(line.discountPercent)))}
                  {line.trackBatches ? " · batch numbers are entered when the delivery arrives" : ""}
                </p>
                {warning ? <p className="notice-row">{warning}</p> : null}
                {errors[`line-${line.key}`] ? <p className="field-error">{errors[`line-${line.key}`]}</p> : null}
              </div>
            );
          })}
          <PurchasingItemSearch supplierId={form.supplierId || null} onPick={(item) => set("lines", [...form.lines, orderLineFromItem(item)])} />

          <p className="form-section">Totals</p>
          <div className="form-row">
            <TextField label="Freight" type="number" placeholder="0.00" value={form.freightAmount} error={errors.freightAmount} onChange={(value) => set("freightAmount", value)} />
            <TextField
              label="Other costs"
              type="number"
              placeholder="0.00"
              value={form.otherCostAmount}
              error={errors.otherCostAmount}
              onChange={(value) => set("otherCostAmount", value)}
            />
          </div>
          <TotalsList totals={totals} />
          {belowMinimum ? (
            <p className="notice-row">
              {supplier?.name} has a minimum order of {moneyText(supplier?.minimumOrderValue || 0)} before tax.
            </p>
          ) : null}
          <p className="calc-line">
            {willApprove
              ? "Submitting approves this order straight away. You can then send it to the supplier."
              : "Submitting sends this order for approval. Someone else with approval rights approves it, or an approver can skip approval."}
          </p>
          <div className="chip-row">
            <Button variant="primary" loading={saving} onClick={submit}>
              Save and submit
            </Button>
          </div>
        </div>
      </EditorScreen>
      <ConfirmDialog
        open={confirmDelete}
        title="Delete draft order"
        message="Delete this draft purchase order? It has not been sent to the supplier."
        confirmLabel="Delete"
        onConfirm={remove}
        onClose={() => setConfirmDelete(false)}
      />
    </>
  );
}
