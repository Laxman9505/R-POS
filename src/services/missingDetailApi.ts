import { API } from "../helpers/baseURL";
import { listQuery, type ListFilter, type PagedResult } from "./listApi";

export type MissingSeverity = "blocking" | "improve";
export type MissingFix = "price" | "cost" | "barcode" | "stock" | "editor";

export type MissingRule = {
  code: string;
  label: string;
  reason: string;
  severity: MissingSeverity;
  level: "sku" | "product";
  fix: MissingFix;
  editorTab: string;
  count: number;
};

export type MissingSummary = {
  productCount: number;
  rules: MissingRule[];
};

export type MissingRow = {
  productId: string;
  variantId: string | null;
  productName: string;
  classification: string;
  sku: string | null;
  skuCount: number;
  categoryName: string;
  brandName: string | null;
  sellPriceIncTax: number | null;
  costExTax: number | null;
  taxRate: number | null;
  onHand: number | null;
  detail: string | null;
  costLocked: boolean;
};

export type MissingFilter = ListFilter & {
  code: string;
  categoryId?: string;
  brandId?: string;
  locationId?: string;
};

export type MissingFixRequest = {
  productId: string;
  variantId: string;
  code: string;
  value: string;
};

function scopeQuery(locationId?: string) {
  return locationId ? `?locationId=${encodeURIComponent(locationId)}` : "";
}

export function getMissingSummary(locationId?: string) {
  return API.get<MissingSummary>(`/missing-detail/summary${scopeQuery(locationId)}`).then((response) => response.data);
}

export function listMissing(filter: MissingFilter) {
  const params = new URLSearchParams(listQuery(filter));
  params.set("code", filter.code);
  for (const key of ["categoryId", "brandId", "locationId"] as const) {
    if (filter[key]) {
      params.set(key, filter[key] as string);
    }
  }
  return API.get<PagedResult<MissingRow>>(`/missing-detail?${params.toString()}`).then((response) => response.data);
}

export function fixMissing(request: MissingFixRequest) {
  return API.post<{ variantId: string; message: string }>("/missing-detail/fix", request).then((response) => response.data);
}

export function missingLink(rule: Pick<MissingRule, "fix" | "editorTab">, row: Pick<MissingRow, "productId" | "variantId" | "classification">) {
  if (rule.fix === "stock" && row.variantId) {
    return `/inventory/adjustments/new?variantId=${row.variantId}&type=add`;
  }
  const skuTabs = ["item", "price", "cost", "stock"];
  if (row.variantId && row.classification !== "standard" && skuTabs.includes(rule.editorTab)) {
    return `/products/${row.productId}/skus/${row.variantId}?tab=${rule.editorTab}`;
  }
  return `/products/${row.productId}?tab=${rule.editorTab}`;
}
