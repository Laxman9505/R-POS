import type { ProductFormData } from "../../services/formDataApi";
import { PRODUCT_FILTER_KEYS, type ProductFilterKey, type ProductFilters } from "../../services/productApi";
import { CLASSIFICATIONS, moneyText } from "./model";

export const EMPTY_FILTERS: ProductFilters = Object.fromEntries(PRODUCT_FILTER_KEYS.map((key) => [key, ""])) as ProductFilters;

export const YES_NO = [
  { value: "", label: "Any" },
  { value: "true", label: "Yes" },
  { value: "false", label: "No" },
];

export const SORTS = [
  { value: "", label: "Name A–Z" },
  { value: "name_desc", label: "Name Z–A" },
  { value: "price", label: "Price, low to high" },
  { value: "price_desc", label: "Price, high to low" },
  { value: "created_desc", label: "Newest first" },
  { value: "created", label: "Oldest first" },
  { value: "category", label: "Category" },
  { value: "brand", label: "Brand" },
  { value: "stylecode", label: "Item code" },
];

const YES_NO_LABELS: Partial<Record<ProductFilterKey, [string, string]>> = {
  trackStock: ["Tracks stock", "Stock not tracked"],
  trackBatches: ["Tracks batches", "No batch tracking"],
  hasBarcode: ["Has a barcode", "No barcode"],
  hasPicture: ["Has a picture", "No picture"],
  sellOnline: ["Sold online", "Not sold online"],
  sellInStore: ["Sold in store", "Not sold in store"],
  hasInactiveSku: ["Has an inactive SKU", "All SKUs active"],
  ageRestricted: ["Age restricted", "No age limit"],
};

export function readFilters(params: URLSearchParams): ProductFilters {
  return Object.fromEntries(PRODUCT_FILTER_KEYS.map((key) => [key, params.get(key) ?? ""])) as ProductFilters;
}

export function writeFilters(params: URLSearchParams, filters: ProductFilters) {
  const next = new URLSearchParams(params);
  for (const key of PRODUCT_FILTER_KEYS) {
    if (filters[key]) {
      next.set(key, filters[key]);
    } else {
      next.delete(key);
    }
  }
  return next;
}

export function activeCount(filters: ProductFilters) {
  return PRODUCT_FILTER_KEYS.filter((key) => filters[key]).length;
}

function dateText(value: string) {
  const date = new Date(`${value}T00:00:00`);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString("en-AU", { day: "numeric", month: "short", year: "numeric" });
}

export type FilterChip = { key: ProductFilterKey; label: string };

export function filterChips(filters: ProductFilters, data: ProductFormData): FilterChip[] {
  const named = (list: { id: string; name: string }[] | undefined, id: string) => (list ?? []).find((item) => item.id === id)?.name ?? "Unknown";
  const option = (list: { value: string; label: string }[] | undefined, value: string) => (list ?? []).find((item) => item.value === value)?.label ?? value;
  const chips: FilterChip[] = [];
  for (const key of PRODUCT_FILTER_KEYS) {
    const value = filters[key];
    if (!value) {
      continue;
    }

    const pair = YES_NO_LABELS[key];
    if (pair) {
      chips.push({ key, label: value === "true" ? pair[0] : pair[1] });
      continue;
    }

    switch (key) {
      case "classification":
        chips.push({ key, label: `Type: ${option([...CLASSIFICATIONS], value)}` });
        break;
      case "categoryId": {
        const category = data.categories.find((item) => item.id === value);
        chips.push({ key, label: `Category: ${category ? (category.parentName ? `${category.parentName} / ${category.name}` : category.name) : "Unknown"}` });
        break;
      }
      case "brandId":
        chips.push({ key, label: `Brand: ${named(data.brands, value)}` });
        break;
      case "supplierId":
        chips.push({ key, label: `Supplier: ${named(data.suppliers, value)}` });
        break;
      case "tagId":
        chips.push({ key, label: `Tag: ${named(data.tags, value)}` });
        break;
      case "taxClassId":
        chips.push({ key, label: `Tax: ${named(data.taxClasses, value)}` });
        break;
      case "itemType":
        chips.push({ key, label: `Item type: ${option(data.options.itemTypes, value)}` });
        break;
      case "status":
        chips.push({ key, label: `Status: ${option(data.options.statuses, value)}` });
        break;
      case "locationId":
        chips.push({ key, label: `Sold at: ${named(data.locations, value)}` });
        break;
      case "stock":
        chips.push({ key, label: option(data.options.stockFilters, value) });
        break;
      case "missing":
        chips.push({ key, label: `Missing: ${option(data.options.missingDetails, value)}` });
        break;
      case "rangeMode":
        chips.push({ key, label: `Sold where: ${option(data.options.rangeModes, value)}` });
        break;
      case "priceFrom":
        chips.push({ key, label: `Price from ${moneyText(Number(value))}` });
        break;
      case "priceTo":
        chips.push({ key, label: `Price up to ${moneyText(Number(value))}` });
        break;
      case "createdFrom":
        chips.push({ key, label: `Added from ${dateText(value)}` });
        break;
      case "createdTo":
        chips.push({ key, label: `Added until ${dateText(value)}` });
        break;
    }
  }

  return chips;
}
