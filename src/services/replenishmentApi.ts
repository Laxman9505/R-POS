import { API } from "../helpers/baseURL";
import { listQuery, type ListFilter, type PagedResult } from "./listApi";

export type ReplenishmentOffer = {
  supplierId: string;
  supplierName: string;
  isDefault: boolean;
  supplierSku: string | null;
  unitName: string;
  unitQuantity: number;
  quantity: number;
  units: number;
  unitCost: number;
  minimumOrderQuantity: number | null;
  orderMultiple: number | null;
  leadTimeDays: number;
  minimumOrderValue: number | null;
};

export type ReplenishmentSuggestion = {
  variantId: string;
  productId: string;
  sku: string;
  name: string;
  shortDescription: string | null;
  sellingUnit: string;
  method: string;
  methodLabel: string;
  trigger: number;
  onHand: number;
  onOrder: number;
  inTransit: number;
  position: number;
  need: number;
  draftOrderId: string | null;
  draftOrderNumber: string | null;
  offers: ReplenishmentOffer[];
};

export type ReplenishmentResult = {
  locationId: string;
  locationName: string;
  levelsSet: number;
  lines: ReplenishmentSuggestion[];
};

export type ReplenishmentFilter = {
  locationId: string;
  supplierId?: string;
  categoryId?: string;
  brandId?: string;
  searchKeywords?: string;
};

export type ReplenishmentOrderLine = {
  variantId: string;
  supplierId: string;
  unitName: string;
  quantity: number;
  unitCost: number;
};

export type ReplenishmentOrder = {
  id: string;
  number: string;
  supplierName: string;
  lineCount: number;
  total: number;
};

export type StockLevel = {
  variantId: string;
  productId: string;
  sku: string;
  name: string;
  shortDescription: string | null;
  sellingUnit: string;
  onHand: number;
  isSet: boolean;
  replenishmentMethod: string;
  minimumStock: number | null;
  maximumStock: number | null;
  reorderPoint: number | null;
  reorderQuantity: number | null;
  safetyStock: number | null;
  presentationMinimum: number | null;
  shelfCapacity: number | null;
};

export type StockLevelSave = Omit<StockLevel, "productId" | "sku" | "name" | "shortDescription" | "sellingUnit" | "onHand" | "isSet">;

export type StockLevelFilter = ListFilter & { locationId: string; categoryId?: string; brandId?: string; onlySet?: boolean };

function filterQuery(filter: Record<string, string | boolean | undefined>) {
  const params = new URLSearchParams();
  Object.entries(filter).forEach(([key, value]) => {
    if (value !== undefined && value !== "" && value !== false) {
      params.set(key, String(value));
    }
  });
  return params.toString();
}

export function getReplenishmentSuggestions(filter: ReplenishmentFilter) {
  return API.get<ReplenishmentResult>(`/replenishment/suggestions?${filterQuery(filter)}`).then((response) => response.data);
}

export function createReplenishmentOrders(locationId: string, lines: ReplenishmentOrderLine[]) {
  return API.post<ReplenishmentOrder[]>("/replenishment/orders", { locationId, lines }).then((response) => response.data);
}

export function listStockLevels(filter: StockLevelFilter) {
  const extra = filterQuery({ locationId: filter.locationId, categoryId: filter.categoryId, brandId: filter.brandId, onlySet: filter.onlySet });
  return API.get<PagedResult<StockLevel>>(`/replenishment/levels?${listQuery(filter)}&${extra}`).then((response) => response.data);
}

export function saveStockLevels(locationId: string, rows: StockLevelSave[]) {
  return API.put<{ saved: number }>("/replenishment/levels", { locationId, rows }).then((response) => response.data);
}
