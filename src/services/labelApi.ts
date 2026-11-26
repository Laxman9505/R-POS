import { API } from "../helpers/baseURL";
import type { BarcodeFormat } from "../helpers/barcode";
import { listQuery, type ListFilter, type PagedResult } from "./listApi";

export type LabelSource = "search" | "delivery" | "transfer" | "price_change";

export type LabelLine = {
  variantId: string;
  batchId: string | null;
  quantity: number | null;
  grams: number | null;
};

export type LabelRequest = {
  locationId: string;
  template: string;
  size: string;
  format: BarcodeFormat;
  fields: string[];
  embed: string | null;
  memberGroupId: string | null;
  labelsPerItem: number;
  copies: number;
  lines: LabelLine[];
};

export type LabelPrintRequest = LabelRequest & {
  printerId: string | null;
  source: LabelSource;
  sourceNumber: string | null;
  reprintOf: string | null;
};

export type LabelItem = {
  variantId: string;
  batchId: string | null;
  sku: string;
  name: string;
  barcode: string | null;
  barcodeText: string | null;
  priceIncTax: number;
  salePriceIncTax: number | null;
  saleName: string | null;
  saleEndsAt: string | null;
  memberPriceIncTax: number | null;
  unitPrice: string | null;
  sellingUnit: string;
  plu: string | null;
  lotCode: string | null;
  expiryDate: string | null;
  dateTypeLabel: string | null;
  origin: string | null;
  grams: number | null;
  quantity: number;
  problems: string[];
};

export type LabelPreview = {
  totalLabels: number;
  items: LabelItem[];
  problems: string[];
};

export type LabelJobListItem = {
  id: string;
  number: string;
  createdAt: string;
  locationName: string;
  template: string;
  templateLabel: string;
  size: string;
  sizeLabel: string;
  itemCount: number;
  labelCount: number;
  copies: number;
  printerName: string | null;
  source: LabelSource;
  sourceLabel: string;
  sourceNumber: string | null;
  createdByName: string | null;
};

export type LabelJob = LabelPrintRequest & {
  id: string;
  number: string;
  createdAt: string;
  createdByName: string | null;
};

export type LabelSourceResult = {
  source: LabelSource;
  number: string;
  locationId: string | null;
  lines: LabelLine[];
};

export function listLabelJobs(filter: ListFilter & { locationId: string }) {
  const query = new URLSearchParams(listQuery(filter));
  if (filter.locationId) {
    query.set("locationId", filter.locationId);
  }
  return API.get<PagedResult<LabelJobListItem>>(`/label/job?${query}`).then((response) => response.data);
}

export function getLabelJob(id: string) {
  return API.get<LabelJob>(`/label/job/${id}`).then((response) => response.data);
}

export function getLabelSource(source: LabelSource, id: string) {
  return API.get<LabelSourceResult>(`/label/source/${source}/${id}`).then((response) => response.data);
}

export function previewLabels(request: LabelRequest) {
  return API.post<LabelPreview>("/label/preview", request).then((response) => response.data);
}

export function printLabels(request: LabelPrintRequest) {
  return API.post<LabelJob>("/label/job", request).then((response) => response.data);
}
