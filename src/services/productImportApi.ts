import { downloadFile } from "../helpers/download";
import { API } from "../helpers/baseURL";
import { productQuery, type ProductListFilter } from "./productApi";

export type ProductImportFile = {
  fileName: string;
  fileBase64: string;
};

export type ProductImportError = {
  rowNumber: number | null;
  message: string;
};

export type ProductImportSku = {
  rowNumber: number;
  sku: string;
  options: string;
  priceIncTax: number | null;
  action: "create" | "update" | "skip";
};

export type ProductImportItem = {
  itemCode: string;
  name: string;
  action: "create" | "update" | "skip";
  productId: string | null;
  skus: ProductImportSku[];
  errors: ProductImportError[];
};

export type ProductImportPreview = {
  fileName: string;
  totalRows: number;
  itemsToCreate: number;
  itemsToUpdate: number;
  itemsSkipped: number;
  skusToCreate: number;
  skusToUpdate: number;
  categoriesToCreate: string[];
  brandsToCreate: string[];
  optionsToCreate: string[];
  fileErrors: string[];
  items: ProductImportItem[];
};

export type ProductImportResult = {
  itemsCreated: number;
  itemsUpdated: number;
  itemsSkipped: number;
  skusCreated: number;
  skusUpdated: number;
  skippedItems: ProductImportItem[];
};

export function downloadProductTemplate() {
  return downloadFile("/product-import/template", "product-import-template.xlsx");
}

export function exportProducts(filter: ProductListFilter) {
  const params = productQuery({ ...filter, page: 1, pageSize: 10 });
  params.delete("page");
  params.delete("pageSize");
  return downloadFile(`/product-import/export?${params.toString()}`, "products.xlsx");
}

export function previewProductImport(request: ProductImportFile) {
  return API.post<ProductImportPreview>("/product-import/preview", request).then((response) => response.data);
}

export function importProducts(request: ProductImportFile) {
  return API.post<ProductImportResult>("/product-import", request).then((response) => response.data);
}
