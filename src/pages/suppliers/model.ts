import { primaryLocationId, type ValueOption } from "../../services/formDataApi";
import type { CreditStatus, InvoicePaymentStatus, InvoiceStatus, OrderStatus, PurchaseOrderLine, PurchasingItem, ReceiptStatus } from "../../services/purchasingApi";
import type { StockBatchOption, StockStatus } from "../../services/stockApi";
import { lineKey } from "../inventory/model";

export { lineKey, moneyText, optionLabel, plural, quantityText } from "../inventory/model";

export const MODULE_TABS = [
  { id: "suppliers", label: "Suppliers" },
  { id: "orders", label: "Purchase orders" },
  { id: "receipts", label: "Deliveries" },
  { id: "invoices", label: "Invoices" },
  { id: "credits", label: "Credit notes" },
] as const;

export type ModuleTab = (typeof MODULE_TABS)[number]["id"];

export const ORDERS = "/suppliers/orders";
export const RECEIPTS = "/suppliers/receipts";
export const CREDITS = "/suppliers/credits";
export const INVOICES = "/suppliers/invoices";
export const NEW_BATCH = "new";

export const ORDER_STATUS: Record<OrderStatus, string> = {
  draft: "pill pill-off",
  awaiting_approval: "pill pill-warn",
  approved: "pill pill-zone",
  sent: "pill pill-zone",
  part_received: "pill pill-warn",
  received: "pill",
  closed: "pill pill-off",
  cancelled: "pill pill-bad",
};

export const RECEIPT_STATUS: Record<ReceiptStatus, string> = {
  draft: "pill pill-warn",
  posted: "pill",
};

export const CREDIT_STATUS: Record<CreditStatus, string> = {
  draft: "pill pill-off",
  submitted: "pill pill-warn",
  applied: "pill",
  cancelled: "pill pill-bad",
};

export const INVOICE_STATUS: Record<InvoiceStatus, string> = {
  draft: "pill pill-off",
  awaiting_approval: "pill pill-warn",
  approved: "pill",
  cancelled: "pill pill-bad",
};

export const PAYMENT_STATUS: Record<InvoicePaymentStatus, string> = {
  unpaid: "pill pill-zone",
  part_paid: "pill pill-warn",
  paid: "pill",
  overdue: "pill pill-bad",
};

export const ORDER_FILTER = [
  { value: "", label: "All orders" },
  { value: "open", label: "Open (approved, sent or part received)" },
  { value: "draft", label: "Draft" },
  { value: "awaiting_approval", label: "Awaiting approval" },
  { value: "approved", label: "Approved" },
  { value: "sent", label: "Sent" },
  { value: "part_received", label: "Part received" },
  { value: "received", label: "Received" },
  { value: "closed", label: "Closed" },
  { value: "cancelled", label: "Cancelled" },
];

export function today() {
  return new Date().toISOString().slice(0, 10);
}

export function dateText(value: string | null | undefined) {
  return value ? new Date(value).toLocaleDateString() : "—";
}

export function dateInput(value: string | null | undefined) {
  return value ? value.slice(0, 10) : "";
}

export function numberOr(value: string, fallback = 0) {
  const parsed = Number(value);
  return value.trim() === "" || Number.isNaN(parsed) ? fallback : parsed;
}

export function badNumber(value: string, { min = 0, max, allowEmpty = true }: { min?: number; max?: number; allowEmpty?: boolean } = {}) {
  if (!value.trim()) {
    return !allowEmpty;
  }
  const parsed = Number(value);
  return Number.isNaN(parsed) || parsed < min || (max !== undefined && parsed > max);
}

export function blank(value: string) {
  const text = value.trim();
  return text ? text : null;
}

export function costForUnit(units: { name: string; baseQuantity: number; supplierCostExTax?: number | null }[], fromName: string, toName: string, cost: string) {
  const to = units.find((unit) => unit.name === toName);
  if (to?.supplierCostExTax != null) {
    return String(to.supplierCostExTax);
  }
  const from = units.find((unit) => unit.name === fromName);
  const current = Number(cost);
  if (!to || !from || !cost.trim() || Number.isNaN(current) || !(from.baseQuantity > 0)) {
    return cost;
  }
  return String(Math.round((current / from.baseQuantity) * to.baseQuantity * 10000) / 10000);
}

export function lineNet(quantity: number, unitCost: number, discountPercent: number) {
  return Math.round(quantity * unitCost * (1 - discountPercent / 100) * 100) / 100;
}

export function documentTotals(lines: { quantity: number; unitCost: number; discountPercent: number; taxRate: number }[], taxMode: string, extras: number) {
  let subtotal = 0;
  let tax = 0;
  for (const line of lines) {
    const net = lineNet(line.quantity, line.unitCost, line.discountPercent);
    if (taxMode === "inclusive") {
      const exTax = Math.round((net / (1 + line.taxRate)) * 100) / 100;
      subtotal += exTax;
      tax += net - exTax;
    } else {
      subtotal += net;
      tax += Math.round(net * line.taxRate * 100) / 100;
    }
  }
  return { subtotal, tax, extras, total: subtotal + tax + extras };
}

export type OrderLineDraft = {
  key: string;
  variantId: string;
  sku: string;
  name: string;
  trackBatches: boolean;
  taxRate: number;
  units: { name: string; baseQuantity: number; supplierCostExTax: number | null; barcode?: string | null }[];
  supplierSku: string;
  barcode: string;
  unitName: string;
  quantity: string;
  unitCost: string;
  discountPercent: string;
  instructions: string;
  minimumOrderQuantity: number | null;
  orderMultiple: number | null;
};

export function orderLineFromItem(item: PurchasingItem): OrderLineDraft {
  const unit = item.units.find((entry) => entry.name === item.defaultUnitName) || item.units[0];
  const cost = unit?.supplierCostExTax ?? (unit && unit.baseQuantity !== 1 ? null : item.buyPriceExTax) ?? item.averageCostExTax * (unit?.baseQuantity || 1);
  return {
    key: lineKey(),
    variantId: item.variantId,
    sku: item.sku,
    name: item.name,
    trackBatches: item.trackBatches,
    taxRate: item.taxRate,
    units: item.units,
    supplierSku: item.supplierSku || "",
    barcode: unit?.barcode || "",
    unitName: unit?.name || "Each",
    quantity: item.minimumOrderQuantity ? String(item.minimumOrderQuantity) : "",
    unitCost: cost ? String(Math.round(cost * 100) / 100) : "",
    discountPercent: "",
    instructions: "",
    minimumOrderQuantity: item.minimumOrderQuantity,
    orderMultiple: item.orderMultiple,
  };
}

export function orderLineFromRecord(line: PurchaseOrderLine, item: PurchasingItem | undefined): OrderLineDraft {
  return {
    key: lineKey(),
    variantId: line.variantId,
    sku: line.sku,
    name: line.productName,
    trackBatches: line.trackBatches,
    taxRate: line.taxRate,
    units: item?.units?.length ? item.units : [{ name: line.unitName, baseQuantity: line.unitQuantity, supplierCostExTax: null }],
    supplierSku: line.supplierSku || "",
    barcode: line.barcode || "",
    unitName: line.unitName,
    quantity: String(line.quantity),
    unitCost: String(line.unitCost),
    discountPercent: line.discountPercent ? String(line.discountPercent) : "",
    instructions: line.instructions || "",
    minimumOrderQuantity: item?.minimumOrderQuantity ?? null,
    orderMultiple: item?.orderMultiple ?? null,
  };
}

export type ReceiptLineDraft = {
  key: string;
  purchaseOrderLineId: string | null;
  variantId: string;
  sku: string;
  name: string;
  barcode: string;
  trackBatches: boolean;
  batches: StockBatchOption[];
  units: { name: string; baseQuantity: number }[];
  unitName: string;
  ordered: number | null;
  received: number | null;
  quantity: string;
  unitCost: string;
  batchId: string;
  areaId: string;
  newLotCode: string;
  newDateType: string;
  newExpiryDate: string;
  note: string;
};

export type CreditLineDraft = {
  key: string;
  variantId: string;
  sku: string;
  name: string;
  batches: StockBatchOption[];
  batchId: string;
  areaId: string;
  supplierSku: string;
  quantity: string;
  unitCredit: string;
  taxRate: number | null;
  lineReason: string;
  disposition: string;
  fromStatus: StockStatus;
  note: string;
};

export function stockMovesFor(treatment: string, disposition: string, stage: "submit" | "apply") {
  const leaves = disposition === "return_to_supplier" || disposition === "dispose";
  if (treatment === "remove_when_dispatched") {
    if (stage === "apply") {
      return "";
    }
    return leaves ? "removed from stock" : disposition === "quarantine" ? "moved to quarantine" : "";
  }
  if (treatment === "quarantine_until_resolved") {
    if (stage === "submit") {
      return leaves || disposition === "quarantine" ? "moved to quarantine" : "";
    }
    return leaves ? "removed from quarantine" : "";
  }
  return "";
}

export function treatmentNote(treatment: string) {
  switch (treatment) {
    case "remove_when_dispatched":
      return "Submitting removes returned and disposed lines from stock, and moves quarantine lines into quarantine.";
    case "quarantine_until_resolved":
      return "Submitting moves the stock into quarantine. Applying the credit removes returned and disposed lines from quarantine.";
    case "already_removed":
      return "Stock was already written off or adjusted, so this credit note does not move stock.";
    default:
      return "This credit note does not move stock.";
  }
}

export function optionsOf(options: ValueOption[], keep?: string) {
  return keep && !options.some((option) => option.value === keep) ? [...options, { value: keep, label: keep }] : options;
}

export function shipToDefault<T extends { id: string; isPrimary?: boolean; headOfficeSupplyOnly?: boolean }>(locations: readonly T[]) {
  const shippable = locations.filter((entry) => !entry.headOfficeSupplyOnly);
  return shippable.find((entry) => entry.id === primaryLocationId(shippable));
}
