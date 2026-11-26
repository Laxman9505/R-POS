import { API } from "../helpers/baseURL";
import { downloadFile } from "../helpers/download";
import { documentQuery, exportQuery, type DocumentEvent, type DocumentFilter, type PagedResult } from "./listApi";
import type { StockStatus } from "./stockApi";

export type OrderStatus = "draft" | "awaiting_approval" | "approved" | "sent" | "part_received" | "received" | "closed" | "cancelled";
export type ReceiptStatus = "draft" | "posted";
export type CreditStatus = "draft" | "submitted" | "applied" | "cancelled";

export type PurchasingSettings = {
  approvalRequired: boolean;
  approvalThreshold: number | null;
  receiveTolerancePercent: number;
  allowReceiveWithoutOrder: boolean;
  priceTolerancePercent: number;
  totalTolerance: number;
  updatedAt?: string | null;
  updatedByName?: string | null;
};

export type DocumentTotals = {
  subtotal: number;
  tax: number;
  extras: number;
  total: number;
};

export type PurchasingUnit = {
  name: string;
  baseQuantity: number;
  supplierCostExTax: number | null;
  barcode?: string | null;
};

export type PurchasingItem = {
  variantId: string;
  productId: string;
  sku: string;
  name: string;
  shortDescription: string;
  sellingUnit: string;
  trackBatches: boolean;
  catchWeight: boolean;
  taxRate: number;
  averageCostExTax: number;
  hasOffer: boolean;
  supplierSku: string | null;
  buyPriceExTax: number | null;
  minimumOrderQuantity: number | null;
  orderMultiple: number | null;
  defaultUnitName: string | null;
  units: PurchasingUnit[];
};

export type PurchaseOrderListItem = {
  id: string;
  number: string;
  supplierId: string;
  supplierName: string;
  locationId: string;
  locationName: string;
  status: OrderStatus;
  statusLabel: string;
  orderDate: string;
  expectedDate: string | null;
  lineCount: number;
  total: number;
  requestedByName: string | null;
};

export type PurchaseOrderLine = {
  id: string;
  variantId: string;
  productId: string;
  sku: string;
  productName: string;
  supplierSku: string | null;
  barcode: string | null;
  unitName: string;
  unitQuantity: number;
  quantity: number;
  unitCost: number;
  discountPercent: number;
  taxRate: number;
  instructions: string | null;
  trackBatches: boolean;
  lineTotal: number;
  receivedQuantity: number;
  outstandingQuantity: number;
};

export type PurchaseOrderReceipt = {
  id: string;
  number: string;
  status: string;
  supplierReference: string | null;
  receivedAt: string | null;
};

export type PurchaseOrder = PurchaseOrderListItem & {
  purchasingCompanyId: string | null;
  purchasingCompanyName: string | null;
  orderType: string;
  costCentre: string | null;
  supplierReference: string | null;
  currencyCode: string;
  deliveryMethod: string;
  deliveryAddress: string | null;
  instructions: string | null;
  paymentTerms: string | null;
  taxMode: string;
  freightAmount: number;
  otherCostAmount: number;
  requestedByUserId: string | null;
  submittedAt: string | null;
  approvedAt: string | null;
  approvedByName: string | null;
  approvalSkipped: boolean;
  sentAt: string | null;
  sentTo: string | null;
  supplierEmail: string | null;
  closedAt: string | null;
  closeReason: string | null;
  createdAt: string;
  totals: DocumentTotals;
  canApprove: boolean;
  isRequester: boolean;
  lines: PurchaseOrderLine[];
  receipts: PurchaseOrderReceipt[];
  events: DocumentEvent[];
};

export type PurchaseOrderLineSave = {
  variantId: string;
  supplierSku: string | null;
  barcode: string | null;
  unitName: string | null;
  quantity: number;
  unitCost: number;
  discountPercent: number;
  instructions: string | null;
};

export type PurchaseOrderSave = {
  supplierId: string;
  locationId: string;
  purchasingCompanyId: string | null;
  orderType: string;
  costCentre: string | null;
  supplierReference: string | null;
  orderDate: string;
  expectedDate: string | null;
  deliveryMethod: string;
  deliveryAddress: string | null;
  instructions: string | null;
  paymentTerms: string | null;
  taxMode: string;
  freightAmount: number;
  otherCostAmount: number;
  lines: PurchaseOrderLineSave[];
};

export type PurchaseOrderSend = {
  sendEmail: boolean;
  to: string | null;
  message: string | null;
};

export type GoodsReceiptListItem = {
  id: string;
  number: string;
  purchaseOrderId: string | null;
  purchaseOrderNumber: string | null;
  supplierName: string;
  locationName: string;
  supplierReference: string | null;
  status: ReceiptStatus;
  statusLabel: string;
  lineCount: number;
  total: number;
  receivedAt: string | null;
  createdAt: string;
  receivedByName: string | null;
};

export type GoodsReceiptLine = {
  id: string;
  purchaseOrderLineId: string | null;
  variantId: string;
  productId: string;
  sku: string;
  productName: string;
  barcode: string | null;
  unitName: string;
  unitQuantity: number;
  quantity: number;
  baseQuantity: number;
  unitCost: number;
  taxRate: number;
  batchId: string | null;
  lotCode: string | null;
  areaId: string | null;
  areaName: string | null;
  newLotCode: string | null;
  newDateType: string | null;
  newExpiryDate: string | null;
  actualWeight: number | null;
  status: StockStatus;
  note: string | null;
  lineTotal: number;
};

export type GoodsReceipt = GoodsReceiptListItem & {
  supplierId: string;
  locationId: string;
  taxMode: string;
  note: string | null;
  totals: DocumentTotals;
  shortageCreditNoteId: string | null;
  shortageCreditNoteNumber: string | null;
  lines: GoodsReceiptLine[];
  events: DocumentEvent[];
};

export type GoodsReceiptLineSave = {
  purchaseOrderLineId: string | null;
  variantId: string;
  unitName: string | null;
  quantity: number;
  unitCost: number;
  batchId: string | null;
  areaId: string | null;
  newBatch: { lotCode: string; dateType: string; expiryDate: string | null } | null;
  actualWeight: number | null;
  note: string | null;
};

export type GoodsReceiptSave = {
  purchaseOrderId: string | null;
  supplierId: string | null;
  locationId: string | null;
  supplierReference: string | null;
  note: string | null;
  post: boolean;
  creditShortages: boolean;
  lines: GoodsReceiptLineSave[];
};

export type CreditNoteListItem = {
  id: string;
  number: string;
  supplierName: string;
  locationName: string;
  purchaseOrderNumber: string | null;
  recallNumber: string | null;
  supplierCreditNumber: string | null;
  status: CreditStatus;
  statusLabel: string;
  reason: string;
  creditDate: string;
  lineCount: number;
  total: number;
};

export type CreditNoteLine = {
  id: string;
  variantId: string;
  productId: string;
  sku: string;
  productName: string;
  batchId: string | null;
  lotCode: string | null;
  areaId: string | null;
  areaName: string | null;
  supplierSku: string | null;
  quantity: number;
  unitCredit: number;
  taxRate: number;
  lineReason: string;
  disposition: string;
  fromStatus: StockStatus;
  note: string | null;
  lineTotal: number;
};

export type CreditNote = CreditNoteListItem & {
  supplierId: string;
  locationId: string;
  purchaseOrderId: string | null;
  goodsReceiptId: string | null;
  goodsReceiptNumber: string | null;
  recallId: string | null;
  supplierInvoiceNumber: string | null;
  returnAuthorisation: string | null;
  resolution: string;
  returnFreight: string;
  inventoryTreatment: string;
  freightAdjustment: number;
  notes: string | null;
  submittedAt: string | null;
  appliedAt: string | null;
  appliedByName: string | null;
  createdAt: string;
  createdByName: string | null;
  totals: DocumentTotals;
  lines: CreditNoteLine[];
  events: DocumentEvent[];
};

export type CreditNoteLineSave = {
  variantId: string;
  batchId: string | null;
  areaId: string | null;
  supplierSku: string | null;
  quantity: number;
  unitCredit: number;
  taxRate: number | null;
  lineReason: string | null;
  disposition: string;
  fromStatus: StockStatus;
  note: string | null;
};

export type CreditNoteSave = {
  supplierId: string | null;
  locationId: string | null;
  purchaseOrderId: string | null;
  goodsReceiptId: string | null;
  recallId: string | null;
  creditDate: string;
  supplierCreditNumber: string | null;
  supplierInvoiceNumber: string | null;
  returnAuthorisation: string | null;
  reason: string;
  resolution: string;
  returnFreight: string;
  inventoryTreatment: string;
  freightAdjustment: number;
  notes: string | null;
  lines: CreditNoteLineSave[];
};

export function exportPurchaseOrders(filter: DocumentFilter) {
  return downloadFile(`/purchase-order/export?${exportQuery(filter)}`, "purchase-orders.xlsx");
}

export function exportGoodsReceipts(filter: DocumentFilter) {
  return downloadFile(`/goods-receipt/export?${exportQuery(filter)}`, "deliveries.xlsx");
}

export function exportCreditNotes(filter: DocumentFilter) {
  return downloadFile(`/purchase-credit-note/export?${exportQuery(filter)}`, "credit-notes.xlsx");
}

export function getPurchasingSettings() {
  return API.get<PurchasingSettings>("/purchasing/settings").then((response) => response.data);
}

export function savePurchasingSettings(request: PurchasingSettings) {
  return API.put<PurchasingSettings>("/purchasing/settings", request).then((response) => response.data);
}

export function searchPurchasingItems(supplierId: string | null, searchKeywords: string, variantId?: string) {
  const query = new URLSearchParams();
  if (supplierId) {
    query.set("supplierId", supplierId);
  }
  if (searchKeywords) {
    query.set("searchKeywords", searchKeywords);
  }
  if (variantId) {
    query.set("variantId", variantId);
  }
  return API.get<PurchasingItem[]>(`/purchasing/items?${query}`).then((response) => response.data);
}

export function listPurchaseOrders(filter: DocumentFilter) {
  return API.get<PagedResult<PurchaseOrderListItem>>(`/purchase-order?${documentQuery(filter)}`).then((response) => response.data);
}

export function getPurchaseOrder(id: string) {
  return API.get<PurchaseOrder>(`/purchase-order/${id}`).then((response) => response.data);
}

export function createPurchaseOrder(request: PurchaseOrderSave) {
  return API.post<PurchaseOrder>("/purchase-order", request).then((response) => response.data);
}

export function updatePurchaseOrder(id: string, request: PurchaseOrderSave) {
  return API.put<PurchaseOrder>(`/purchase-order/${id}`, request).then((response) => response.data);
}

export function deletePurchaseOrder(id: string) {
  return API.delete(`/purchase-order/${id}`).then((response) => response.data);
}

export type PurchaseOrderAction = "submit" | "approve" | "skip-approval" | "return-to-draft" | "cancel";

export function runPurchaseOrderAction(id: string, action: PurchaseOrderAction) {
  return API.post<PurchaseOrder>(`/purchase-order/${id}/${action}`).then((response) => response.data);
}

export function sendPurchaseOrder(id: string, request: PurchaseOrderSend) {
  return API.post<PurchaseOrder>(`/purchase-order/${id}/send`, request).then((response) => response.data);
}

export function closePurchaseOrder(id: string, reason: string) {
  return API.post<PurchaseOrder>(`/purchase-order/${id}/close`, { reason }).then((response) => response.data);
}

export function listGoodsReceipts(filter: DocumentFilter) {
  return API.get<PagedResult<GoodsReceiptListItem>>(`/goods-receipt?${documentQuery(filter)}`).then((response) => response.data);
}

export function getGoodsReceipt(id: string) {
  return API.get<GoodsReceipt>(`/goods-receipt/${id}`).then((response) => response.data);
}

export function createGoodsReceipt(request: GoodsReceiptSave) {
  return API.post<GoodsReceipt>("/goods-receipt", request).then((response) => response.data);
}

export function updateGoodsReceipt(id: string, request: GoodsReceiptSave) {
  return API.put<GoodsReceipt>(`/goods-receipt/${id}`, request).then((response) => response.data);
}

export function deleteGoodsReceipt(id: string) {
  return API.delete(`/goods-receipt/${id}`).then((response) => response.data);
}

export function listCreditNotes(filter: DocumentFilter) {
  return API.get<PagedResult<CreditNoteListItem>>(`/purchase-credit-note?${documentQuery(filter)}`).then((response) => response.data);
}

export function getCreditNote(id: string) {
  return API.get<CreditNote>(`/purchase-credit-note/${id}`).then((response) => response.data);
}

export function createCreditNote(request: CreditNoteSave) {
  return API.post<CreditNote>("/purchase-credit-note", request).then((response) => response.data);
}

export function updateCreditNote(id: string, request: CreditNoteSave) {
  return API.put<CreditNote>(`/purchase-credit-note/${id}`, request).then((response) => response.data);
}

export type CreditNoteAction = "submit" | "apply" | "cancel";

export function runCreditNoteAction(id: string, action: CreditNoteAction) {
  return API.post<CreditNote>(`/purchase-credit-note/${id}/${action}`).then((response) => response.data);
}

export type InvoiceStatus = "draft" | "awaiting_approval" | "approved" | "cancelled";
export type InvoicePaymentStatus = "unpaid" | "part_paid" | "paid" | "overdue";

export type SupplierInvoiceListItem = {
  id: string;
  number: string;
  supplierId: string;
  supplierName: string;
  supplierInvoiceNumber: string;
  locationName: string;
  invoiceDate: string;
  dueDate: string;
  status: InvoiceStatus;
  statusLabel: string;
  taxMode: string;
  total: number;
  paid: number;
  owed: number;
  paymentStatus: InvoicePaymentStatus;
  paymentStatusLabel: string;
  receiptNumbers: string[];
  createdAt: string;
};

export type SupplierInvoiceLine = {
  id?: string;
  kind: "item" | "charge";
  goodsReceiptLineId: string | null;
  goodsReceiptId: string | null;
  goodsReceiptNumber: string | null;
  variantId: string | null;
  productId: string | null;
  sku: string | null;
  productName: string | null;
  chargeType: string | null;
  chargeTypeLabel?: string | null;
  allocation: string | null;
  allocationLabel?: string | null;
  description: string | null;
  unitName: string;
  unitQuantity: number;
  quantity: number;
  unitCost: number;
  taxRate: number;
  lineTotal?: number;
  receivedQuantity: number | null;
  receivedUnitCost: number | null;
  orderedUnitCost?: number | null;
  otherInvoicedQuantity?: number | null;
  matched?: boolean;
  problems?: string[];
};

export type SupplierInvoiceReceipt = { id: string; number: string; supplierName: string; supplierReference?: string | null; receivedAt: string | null };

export type SupplierPayment = {
  id: string;
  paidOn: string;
  amount: number;
  method: string;
  methodLabel: string;
  reference: string | null;
  note: string | null;
  createdByName: string | null;
  createdAt: string;
};

export type LandedCostAllocation = {
  id: string;
  kind: string;
  kindLabel: string;
  sku: string;
  productName: string;
  goodsReceiptNumber: string;
  amount: number;
  appliedAmount: number;
  receivedQuantity: number;
  heldQuantity: number;
  averageCostBefore: number;
  averageCostAfter: number;
};

export type SupplierInvoice = SupplierInvoiceListItem & {
  locationId: string;
  purchaseOrderId: string | null;
  purchaseOrderNumber: string | null;
  supplierTotal: number;
  notes: string | null;
  supplierPaymentTerms: string | null;
  submittedAt: string | null;
  approvedAt: string | null;
  approvedByName: string | null;
  cancelledAt: string | null;
  createdByName: string | null;
  totals: DocumentTotals;
  totalDifference: number;
  matched: boolean;
  problems: string[];
  needsApprover: boolean;
  stockCostChange: number;
  receipts: SupplierInvoiceReceipt[];
  lines: SupplierInvoiceLine[];
  payments: SupplierPayment[];
  allocations: LandedCostAllocation[];
  events: DocumentEvent[];
};

export type SupplierInvoicePrepared = {
  supplierId: string;
  locationId: string;
  purchaseOrderId: string | null;
  purchaseOrderNumber: string | null;
  taxMode: string;
  supplierInvoiceNumber: string | null;
  invoiceDate: string;
  dueDate: string;
  receipts: SupplierInvoiceReceipt[];
  lines: SupplierInvoiceLine[];
};

export type SupplierInvoiceSave = {
  supplierId: string;
  locationId: string;
  supplierInvoiceNumber: string;
  invoiceDate: string;
  dueDate: string | null;
  taxMode: string;
  supplierTotal: number;
  notes: string | null;
  receiptIds: string[];
  lines: { kind: string; goodsReceiptLineId: string | null; chargeType: string | null; allocation: string | null; description: string | null; quantity: number; unitCost: number; taxRate: number | null }[];
};

export type SupplierInvoiceSummary = { owed: number; overdue: number; dueThisWeek: number; awaitingApproval: number; drafts: number };

export type SupplierInvoiceFilter = DocumentFilter & { paymentStatus?: string; goodsReceiptId?: string };

function invoiceQuery(filter: SupplierInvoiceFilter) {
  const query = documentQuery(filter);
  if (filter.paymentStatus) {
    query.set("paymentStatus", filter.paymentStatus);
  }
  if (filter.goodsReceiptId) {
    query.set("goodsReceiptId", filter.goodsReceiptId);
  }
  return query;
}

const invoice = (request: Promise<{ data: SupplierInvoice }>) => request.then((response) => response.data);

export function listSupplierInvoices(filter: SupplierInvoiceFilter) {
  return API.get<PagedResult<SupplierInvoiceListItem>>(`/supplier-invoice?${invoiceQuery(filter)}`).then((response) => response.data);
}

export function exportSupplierInvoices(filter: SupplierInvoiceFilter) {
  const query = invoiceQuery({ ...filter, page: 1, pageSize: 10 });
  query.delete("page");
  query.delete("pageSize");
  return downloadFile(`/supplier-invoice/export?${query}`, "supplier-invoices.xlsx");
}

export function getSupplierInvoiceSummary() {
  return API.get<SupplierInvoiceSummary>("/supplier-invoice/summary").then((response) => response.data);
}

export function prepareSupplierInvoice(receiptIds: string[]) {
  const query = new URLSearchParams();
  receiptIds.forEach((id) => query.append("receiptIds", id));
  return API.get<SupplierInvoicePrepared>(`/supplier-invoice/prepare?${query}`).then((response) => response.data);
}

export function getSupplierInvoice(id: string) {
  return invoice(API.get<SupplierInvoice>(`/supplier-invoice/${id}`));
}

export function createSupplierInvoice(request: SupplierInvoiceSave) {
  return invoice(API.post<SupplierInvoice>("/supplier-invoice", request));
}

export function updateSupplierInvoice(id: string, request: SupplierInvoiceSave) {
  return invoice(API.put<SupplierInvoice>(`/supplier-invoice/${id}`, request));
}

export function deleteSupplierInvoice(id: string) {
  return API.delete(`/supplier-invoice/${id}`).then((response) => response.data);
}

export function runSupplierInvoiceAction(id: string, action: "submit" | "approve") {
  return invoice(API.post<SupplierInvoice>(`/supplier-invoice/${id}/${action}`));
}

export function cancelSupplierInvoice(id: string, reason: string) {
  return invoice(API.post<SupplierInvoice>(`/supplier-invoice/${id}/cancel`, { reason }));
}

export function addSupplierPayment(id: string, request: { paidOn: string; amount: number; method: string; reference: string | null; note: string | null }) {
  return invoice(API.post<SupplierInvoice>(`/supplier-invoice/${id}/payment`, request));
}

export function removeSupplierPayment(id: string, paymentId: string) {
  return invoice(API.delete<SupplierInvoice>(`/supplier-invoice/${id}/payment/${paymentId}`));
}

