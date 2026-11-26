import { API } from "../helpers/baseURL";
import { downloadFile } from "../helpers/download";
import { documentQuery, exportQuery, type DocumentEvent, type DocumentFilter, type PagedResult } from "./listApi";
import type { StockBatchOption } from "./stockApi";

export type TransferStatus = "draft" | "scheduled" | "blocked" | "in_transit" | "variance" | "received" | "cancelled";

export type StockTransferListItem = {
  id: string;
  number: string;
  fromLocationId: string;
  fromLocationName: string;
  toLocationId: string;
  toLocationName: string;
  status: TransferStatus;
  statusLabel: string;
  scheduledFor: string | null;
  expectedAt: string | null;
  sentAt: string | null;
  receivedAt: string | null;
  createdAt: string;
  lineCount: number;
  units: number;
  valueExTax: number;
};

export type StockTransferLine = {
  id: string;
  variantId: string;
  productId: string;
  sku: string;
  productName: string;
  sellingUnit: string;
  trackBatches: boolean;
  batchId: string | null;
  lotCode: string | null;
  fromAreaId: string | null;
  fromAreaName: string | null;
  toAreaId: string | null;
  toAreaName: string | null;
  quantity: number;
  receivedQuantity: number;
  writtenOffQuantity: number;
  outstandingQuantity: number;
  unitCostExTax: number;
  valueExTax: number;
};

export type StockTransfer = StockTransferListItem & {
  deliveryMethod: string;
  carrier: string | null;
  notes: string | null;
  blockedReason: string | null;
  ownerNote: string;
  sentByName: string | null;
  receivedByName: string | null;
  createdByName: string | null;
  outstandingUnits: number;
  writtenOffUnits: number;
  writtenOffValueExTax: number;
  lines: StockTransferLine[];
  events: DocumentEvent[];
};

export type StockTransferSummary = {
  draft: number;
  scheduled: number;
  blocked: number;
  inTransit: number;
  variance: number;
  receivedToday: number;
};

export type StockTransferBatch = StockBatchOption & { available: number };

export type StockTransferItem = {
  variantId: string;
  productId: string;
  sku: string;
  name: string;
  shortDescription: string;
  sellingUnit: string;
  trackBatches: boolean;
  averageCostExTax: number;
  available: number;
  availableWithoutBatch: number;
  destinationOnHand: number;
  rangedAtDestination: boolean;
  batches: StockTransferBatch[];
  places: StockPlace[];
};

export type StockPlace = {
  batchId: string | null;
  areaId: string | null;
  available: number;
};

export type StockTransferSuggestion = {
  variantId: string;
  sku: string;
  name: string;
  quantity: number;
  destinationOnHand: number;
  destinationMinimum: number;
  available: number;
};

export type StockTransferSave = {
  fromLocationId: string;
  toLocationId: string;
  scheduledFor: string | null;
  expectedAt: string | null;
  deliveryMethod: string;
  carrier: string | null;
  notes: string | null;
  lines: { variantId: string; batchId: string | null; fromAreaId: string | null; toAreaId: string | null; quantity: number }[];
};

export type StockTransferReceive = {
  note: string | null;
  lines: { lineId: string; toAreaId: string | null; quantity: number }[];
};

export function listStockTransfers(filter: DocumentFilter) {
  return API.get<PagedResult<StockTransferListItem>>(`/stock-transfer?${documentQuery(filter)}`).then((response) => response.data);
}

export function getStockTransferSummary() {
  return API.get<StockTransferSummary>("/stock-transfer/summary").then((response) => response.data);
}

export function exportStockTransfers(filter: DocumentFilter) {
  return downloadFile(`/stock-transfer/export?${exportQuery(filter)}`, "stock-transfers.xlsx");
}

export function searchStockTransferItems(fromLocationId: string, toLocationId: string | null, searchKeywords: string, variantId?: string) {
  const query = new URLSearchParams({ fromLocationId });
  if (toLocationId) {
    query.set("toLocationId", toLocationId);
  }
  if (searchKeywords) {
    query.set("searchKeywords", searchKeywords);
  }
  if (variantId) {
    query.set("variantId", variantId);
  }
  return API.get<StockTransferItem[]>(`/stock-transfer/items?${query}`).then((response) => response.data);
}

export function getStockTransferSuggestions(fromLocationId: string, toLocationId: string) {
  const query = new URLSearchParams({ fromLocationId, toLocationId });
  return API.get<StockTransferSuggestion[]>(`/stock-transfer/suggestions?${query}`).then((response) => response.data);
}

export function getStockTransfer(id: string) {
  return API.get<StockTransfer>(`/stock-transfer/${id}`).then((response) => response.data);
}

export function createStockTransfer(request: StockTransferSave) {
  return API.post<StockTransfer>("/stock-transfer", request).then((response) => response.data);
}

export function updateStockTransfer(id: string, request: StockTransferSave) {
  return API.put<StockTransfer>(`/stock-transfer/${id}`, request).then((response) => response.data);
}

export function sendStockTransfer(id: string) {
  return API.post<StockTransfer>(`/stock-transfer/${id}/send`).then((response) => response.data);
}

export function receiveStockTransfer(id: string, request: StockTransferReceive) {
  return API.post<StockTransfer>(`/stock-transfer/${id}/receive`, request).then((response) => response.data);
}

export function writeOffStockTransfer(id: string, reason: string) {
  return API.post<StockTransfer>(`/stock-transfer/${id}/write-off`, { reason }).then((response) => response.data);
}

export function cancelStockTransfer(id: string) {
  return API.post<StockTransfer>(`/stock-transfer/${id}/cancel`).then((response) => response.data);
}
