import { API } from "../helpers/baseURL";
import { listQuery, type ListFilter, type PagedResult } from "./listApi";

export type StockStatus = "sellable" | "damaged" | "quarantine";
export type AdjustmentType = "add" | "remove" | "status" | "batch" | "area";

export type StockSummary = {
  onHand: number;
  availableToSell: number;
  sellable: number;
  damaged: number;
  quarantine: number;
  expired: number;
  unsellable: number;
  onOrder: number;
  inTransit: number;
};

export type StockLot = StockSummary & {
  batchId: string | null;
  lotCode: string | null;
  dateType: string | null;
  expiryDate: string | null;
  isExpired: boolean;
  isRecalled: boolean;
};

export type StockAreaStock = StockSummary & {
  areaId: string | null;
  path: string;
};

export type StockLocation = StockSummary & {
  locationId: string;
  locationName: string;
  lastMovementAt: string | null;
  hasAreas: boolean;
  lots: StockLot[];
  areas: StockAreaStock[];
};

export type VariantStock = {
  variantId: string;
  trackStock: boolean;
  trackBatches: boolean;
  sellingUnit: string;
  averageCostExTax: number;
  totals: StockSummary;
  withoutBatch: number;
  recalls: { recallId: string; number: string; name: string; variantId: string; batchId: string | null }[];
  locations: StockLocation[];
};

export type StockBatchOption = {
  id: string;
  variantId: string;
  lotCode: string;
  dateType: string;
  expiryDate: string | null;
  isExpired: boolean;
  isRecalled: boolean;
};

export type StockItemOption = {
  variantId: string;
  productId: string;
  sku: string;
  name: string;
  shortDescription: string;
  sellingUnit: string;
  trackBatches: boolean;
  averageCostExTax: number;
  batches: StockBatchOption[];
};

export type StockMovement = {
  id: string;
  occurredAt: string;
  locationId: string;
  locationName: string;
  variantId: string;
  productId: string;
  sku: string;
  productName: string;
  lotCode: string | null;
  areaId: string | null;
  areaName: string | null;
  status: StockStatus;
  quantity: number;
  quantityAfter: number;
  unitCostExTax: number;
  valueExTax: number;
  reason: string;
  reasonLabel: string;
  documentType: string;
  documentId: string;
  documentNumber: string;
  createdByName: string | null;
};

export type StockMovementFilter = ListFilter & {
  variantId?: string;
  locationId?: string;
  documentType?: string;
  status?: string;
};

export type StockAdjustmentListItem = {
  id: string;
  number: string;
  locationId: string;
  locationName: string;
  type: AdjustmentType;
  reason: string;
  reasonLabel: string;
  lineCount: number;
  totalQuantity: number;
  reversesNumber: string | null;
  reversedByNumber: string | null;
  createdAt: string;
  createdByName: string | null;
};

export type StockAdjustmentLine = {
  id: string;
  variantId: string;
  productId: string;
  sku: string;
  productName: string;
  batchId: string | null;
  lotCode: string | null;
  toBatchId: string | null;
  toLotCode: string | null;
  areaId: string | null;
  areaName: string | null;
  toAreaId: string | null;
  toAreaName: string | null;
  quantity: number;
  status: StockStatus;
  toStatus: StockStatus | null;
  unitCostExTax: number;
  valueExTax: number;
};

export type StockAdjustment = StockAdjustmentListItem & {
  note: string | null;
  reversesAdjustmentId: string | null;
  reversedByAdjustmentId: string | null;
  lines: StockAdjustmentLine[];
};

export type StockNewBatch = {
  lotCode: string;
  dateType: string;
  expiryDate: string | null;
};

export type StockAdjustmentLineSave = {
  variantId: string;
  batchId: string | null;
  toBatchId: string | null;
  areaId: string | null;
  toAreaId: string | null;
  newBatch: StockNewBatch | null;
  quantity: number;
  status: StockStatus;
  toStatus: StockStatus | null;
  unitCostExTax: number | null;
};

export type StockAdjustmentSave = {
  locationId: string;
  type: AdjustmentType;
  reason: string;
  note: string | null;
  lines: StockAdjustmentLineSave[];
};

export type StockAdjustmentFilter = ListFilter & {
  locationId?: string;
  type?: string;
};

function withFilters(filter: ListFilter, extra: Record<string, string | undefined>) {
  const query = new URLSearchParams(listQuery(filter));
  Object.entries(extra).forEach(([key, value]) => {
    if (value) {
      query.set(key, value);
    }
  });
  return query.toString();
}

export function getVariantStock(variantId: string) {
  return API.get<VariantStock>(`/stock/variant/${variantId}`).then((response) => response.data);
}

export function listStockMovements(filter: StockMovementFilter) {
  const query = withFilters(filter, {
    variantId: filter.variantId,
    locationId: filter.locationId,
    documentType: filter.documentType,
    status: filter.status,
  });
  return API.get<PagedResult<StockMovement>>(`/stock/movements?${query}`).then((response) => response.data);
}

export function searchStockItems(searchKeywords: string, variantId?: string) {
  const params = new URLSearchParams();
  if (searchKeywords) {
    params.set("searchKeywords", searchKeywords);
  }
  if (variantId) {
    params.set("variantId", variantId);
  }
  return API.get<StockItemOption[]>(`/stock/lookup?${params.toString()}`).then((response) => response.data);
}

export function listStockAdjustments(filter: StockAdjustmentFilter) {
  const query = withFilters(filter, {
    locationId: filter.locationId,
    type: filter.type,
  });
  return API.get<PagedResult<StockAdjustmentListItem>>(`/stock-adjustment?${query}`).then((response) => response.data);
}

export function getStockAdjustment(id: string) {
  return API.get<StockAdjustment>(`/stock-adjustment/${id}`).then((response) => response.data);
}

export function createStockAdjustment(request: StockAdjustmentSave) {
  return API.post<StockAdjustment>("/stock-adjustment", request).then((response) => response.data);
}

export function reverseStockAdjustment(id: string) {
  return API.post<StockAdjustment>(`/stock-adjustment/${id}/reverse`).then((response) => response.data);
}
