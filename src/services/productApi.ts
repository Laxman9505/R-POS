import { API } from "../helpers/baseURL";
import { listQuery, type ListFilter, type PagedResult } from "./listApi";

export const PRODUCT_FILTER_KEYS = [
  "classification",
  "categoryId",
  "brandId",
  "supplierId",
  "tagId",
  "taxClassId",
  "itemType",
  "status",
  "locationId",
  "stock",
  "priceFrom",
  "priceTo",
  "trackStock",
  "trackBatches",
  "hasBarcode",
  "hasPicture",
  "sellOnline",
  "sellInStore",
  "hasInactiveSku",
  "ageRestricted",
  "rangeMode",
  "createdFrom",
  "createdTo",
  "missing",
] as const;

export type ProductFilterKey = (typeof PRODUCT_FILTER_KEYS)[number];

export type ProductFilters = Record<ProductFilterKey, string>;

export type ProductListFilter = ListFilter & Partial<ProductFilters>;

export function productQuery(filter: ProductListFilter) {
  const params = new URLSearchParams(listQuery(filter));
  for (const key of PRODUCT_FILTER_KEYS) {
    const value = filter[key];
    if (value) {
      params.set(key, value);
    }
  }
  return params;
}

export type ProductBulkAction =
  | "status"
  | "category"
  | "brand"
  | "tax_class"
  | "add_tag"
  | "remove_tag"
  | "sell_online"
  | "sell_in_store"
  | "sku_active"
  | "delete";

export type ProductBulkRequest = {
  action: ProductBulkAction;
  productIds: string[];
  allMatching: boolean;
  filter?: Partial<ProductFilters> & { searchKeywords?: string };
  status?: string;
  categoryId?: string;
  brandId?: string | null;
  taxClassId?: string;
  tag?: string;
  value?: boolean;
};

export type ProductBulkResult = {
  changed: number;
  failed: number;
  message: string;
  problems: { productId: string; name: string; message: string }[];
};

export type IndustryValue = string | number | boolean | string[];
export type IndustryData = Record<string, IndustryValue>;

export type ProductListItem = {
  id: string;
  name: string;
  styleCode: string | null;
  brandName: string | null;
  categoryName: string;
  classification: string;
  status: string;
  itemType: string;
  variantCount: number;
  sellPriceIncTax: number | null;
  maxSellPriceIncTax: number | null;
  isActive: boolean;
  trackStock: boolean;
  onHand: number | null;
  taxName: string | null;
  createdAt: string;
};

export type ProductImage = {
  url: string | null;
  fileKey: string | null;
  imageBase64: string | null;
  fileName: string | null;
  sortOrder: number;
};

export type ProductImageRecord = {
  id: string;
  url: string;
  fileKey: string | null;
  sortOrder: number;
};

export type ProductAttributeValue = {
  value: string;
  listOrder: number;
};

export type ProductAttributeSave = {
  name: string;
  createsVariants: boolean;
  sortOrder: number;
  values: ProductAttributeValue[];
};

export type ProductFoodInfo = {
  minReceivingShelfLifeDays: number | null;
  allergens: string | null;
  ingredients: string | null;
  nutritionReference: string | null;
  originStatement: string | null;
  australianContentPercent: number | null;
  healthStarRating: number | null;
  dietary: string[];
  storageCondition: string | null;
  storageTemperature: string | null;
};

export type ProductScaleSetting = {
  tareKg: number | null;
  labelBarcode: string;
  useByAfterPackingDays: number | null;
  gradeClaim: string | null;
  labelSize: string;
  allowAiScaleLookup: boolean;
};

export type ProductCompliance = {
  isDangerousGoods: boolean;
  unNumber: string | null;
  dangerousGoodsClass: string | null;
  sdsUrl: string | null;
  containerDepositEligible: boolean;
  containerDepositValue: number | null;
  poisonSchedule: string | null;
};

export type ProductSave = {
  name: string;
  description: string | null;
  styleCode: string | null;
  classification: string;
  brandId: string | null;
  categoryId: string;
  trackStock: boolean;
  rangeMode: string;
  locationIds: string[];
  locationGroupIds: string[];
  handle: string | null;
  salesAccountCode: string | null;
  purchaseAccountCode: string | null;
  status: string;
  itemType: string;
  collection: string | null;
  videoUrl: string | null;
  seoTitle: string | null;
  seoDescription: string | null;
  searchTerms: string | null;
  countryOfOriginId: string | null;
  markdownPolicy: string | null;
  negativeStockAllowed: boolean;
  trackBatches: boolean;
  ageRestricted: boolean;
  minimumAge: number | null;
  warrantyMonths: number | null;
  returnPolicy: string;
  hsCode: string | null;
  customsDescription: string | null;
  exportRestricted: boolean;
  onlineStockRule: string;
  oversellRule: string;
  onlineMinimumQuantity: number | null;
  purchaseLimit: number | null;
  publishToMarketplaces: boolean;
  shopifySync: boolean;
  clickAndCollect: boolean;
  localDelivery: boolean;
  parcelShipping: boolean;
  allowSubstitutions: boolean;
  ownership: string;
  changeApproval: string;
  requireChangeReason: boolean;
  effectiveFrom: string | null;
  effectiveTo: string | null;
  costCentre: string | null;
  industryData: IndustryData;
  foodInfo: ProductFoodInfo | null;
  scaleSetting: ProductScaleSetting | null;
  compliance: ProductCompliance | null;
  tags: string[];
  images: ProductImage[];
  attributes: ProductAttributeSave[];
};

export type ProductVariantSummary = {
  id: string;
  sku: string;
  shortDescription: string;
  sellPriceIncTax: number;
  isActive: boolean;
};

export type ProductAttribute = ProductAttributeSave & {
  id: string;
  values: Array<ProductAttributeValue & { id: string }>;
};

export type Product = {
  id: string;
  name: string;
  description: string | null;
  styleCode: string | null;
  classification: string;
  brandId: string | null;
  brandName: string | null;
  categoryId: string;
  categoryName: string;
  trackStock: boolean;
  rangeMode: string;
  locationIds: string[];
  locationGroupIds: string[];
  handle: string | null;
  salesAccountCode: string | null;
  purchaseAccountCode: string | null;
  status: string;
  itemType: string;
  collection: string | null;
  videoUrl: string | null;
  seoTitle: string | null;
  seoDescription: string | null;
  searchTerms: string | null;
  countryOfOriginId: string | null;
  markdownPolicy: string | null;
  negativeStockAllowed: boolean;
  trackBatches: boolean;
  ageRestricted: boolean;
  minimumAge: number | null;
  warrantyMonths: number | null;
  returnPolicy: string;
  hsCode: string | null;
  customsDescription: string | null;
  exportRestricted: boolean;
  onlineStockRule: string;
  oversellRule: string;
  onlineMinimumQuantity: number | null;
  purchaseLimit: number | null;
  publishToMarketplaces: boolean;
  shopifySync: boolean;
  clickAndCollect: boolean;
  localDelivery: boolean;
  parcelShipping: boolean;
  allowSubstitutions: boolean;
  ownership: string;
  changeApproval: string;
  requireChangeReason: boolean;
  effectiveFrom: string | null;
  effectiveTo: string | null;
  costCentre: string | null;
  industryData: IndustryData;
  foodInfo: ProductFoodInfo | null;
  scaleSetting: ProductScaleSetting | null;
  compliance: ProductCompliance | null;
  countryOfOriginName: string | null;
  tags: Array<{ id: string; name: string }>;
  images: ProductImageRecord[];
  attributes: ProductAttribute[];
  variants: ProductVariantSummary[];
};

export type SkuOption = {
  id: string;
  productId: string;
  sku: string;
  name: string;
  shortDescription: string;
  sellPriceIncTax: number;
};

export type VariantBarcode = {
  code: string;
  barcodeTypeId: string;
  isPrimary: boolean;
  isEnabled: boolean;
  unitName: string | null;
};

export type SupplierOffer = {
  supplierId: string;
  isDefault: boolean;
  supplierSku: string;
  supplierSku2: string | null;
  buyPriceExTax: number;
  leadTimeDays: number;
  notes: string | null;
  isEnabled: boolean;
  minimumOrderQuantity: number | null;
  orderMultiple: number | null;
  purchaseUnitName: string | null;
};

export type VariantPrice = {
  customerGroupId: string | null;
  channelId: string | null;
  priceIncTax: number;
  startsOn: string | null;
  endsOn: string | null;
  minimumQuantity: number | null;
  maximumQuantity: number | null;
  quantityMultiple: number | null;
};

export type VariantLocation = {
  locationId: string;
  replenishmentMethod: string;
  reorderPoint: number | null;
  reorderQuantity: number | null;
  minimumStock: number | null;
  maximumStock: number | null;
  safetyStock: number | null;
  presentationMinimum: number | null;
  shelfCapacity: number | null;
};

export type VariantAttributeChoice = {
  attributeId: string;
  attributeValueId: string;
};

export type ProductComponent = {
  componentVariantId: string;
  quantity: number;
};

export type ProductPack = {
  innerVariantId: string;
  amount: number;
};

export type ProductUnit = {
  unitId: string;
  baseQuantity: number;
  isPurchaseUnit: boolean;
  isSellUnit: boolean;
  sellPriceIncTax: number | null;
  supplierCostExTax: number | null;
  sortOrder: number;
};

export type VariantSave = {
  sku: string;
  shortDescription: string;
  sellPriceIncTax: number;
  priceMode: string;
  markupTargetPercent: number | null;
  averageCostExTax: number;
  directCostExTax: number;
  rrpIncTax: number | null;
  taxClassId: string;
  discountRuleId: string | null;
  weight: number | null;
  weightUnitId: string | null;
  length: number | null;
  width: number | null;
  height: number | null;
  dimensionUnitId: string | null;
  isActive: boolean;
  sellInStore: boolean;
  sellOnline: boolean;
  serialCapture: string;
  plu: string | null;
  sellingUnitId: string | null;
  netContent: number | null;
  netContentUnitId: string | null;
  unitPriceBasis: string | null;
  compareAtPriceIncTax: number | null;
  minimumMarginPercent: number | null;
  franchisePriceExTax: number | null;
  catchWeight: boolean;
  casesPerLayer: number | null;
  layersPerPallet: number | null;
  serialPattern: string | null;
  rfidTagged: boolean;
  rfidScheme: string | null;
  industryData: IndustryData;
  units: ProductUnit[];
  barcodes: VariantBarcode[];
  supplierOffers: SupplierOffer[];
  images: ProductImage[];
  prices: VariantPrice[];
  locations: VariantLocation[];
  attributes: VariantAttributeChoice[];
  components: ProductComponent[];
  pack: ProductPack | null;
};

export type Variant = {
  id: string;
  productId: string;
  sku: string;
  shortDescription: string;
  sellPriceIncTax: number;
  priceExTax: number;
  priceMode: string;
  markupTargetPercent: number | null;
  averageCostExTax: number;
  directCostExTax: number;
  costOfGoods: number;
  rrpIncTax: number | null;
  taxClassId: string;
  discountRuleId: string | null;
  weight: number | null;
  weightUnitId: string | null;
  length: number | null;
  width: number | null;
  height: number | null;
  dimensionUnitId: string | null;
  cubic: number | null;
  isActive: boolean;
  sellInStore: boolean;
  sellOnline: boolean;
  serialCapture: string;
  plu: string | null;
  sellingUnitId: string;
  sellingUnitName: string;
  sellingUnitSymbol: string;
  hasStockHistory: boolean;
  netContent: number | null;
  netContentUnitId: string | null;
  unitPriceBasis: string | null;
  compareAtPriceIncTax: number | null;
  minimumMarginPercent: number | null;
  franchisePriceExTax: number | null;
  catchWeight: boolean;
  casesPerLayer: number | null;
  layersPerPallet: number | null;
  serialPattern: string | null;
  rfidTagged: boolean;
  rfidScheme: string | null;
  industryData: IndustryData;
  units: Array<ProductUnit & { id: string; name: string; symbol: string; impliedUnitCostExTax: number | null }>;
  unitPrice: number | null;
  unitsPerPallet: number | null;
  marginPercent: number | null;
  barcodes: Array<VariantBarcode & { id: string; barcodeTypeName: string; unitId: string | null }>;
  supplierOffers: Array<SupplierOffer & { id: string; supplierName: string; purchaseUnitId: string | null }>;
  images: ProductImageRecord[];
  prices: Array<VariantPrice & { id: string; customerGroupName: string | null; channelName: string | null }>;
  locations: Array<VariantLocation & { id: string; locationName: string }>;
  attributes: Array<VariantAttributeChoice & { id: string; attributeName: string; value: string }>;
  components: Array<ProductComponent & { id: string; sku: string; name: string }>;
  pack: (ProductPack & { id: string; sku: string; name: string }) | null;
};

export function listProducts(filter: ProductListFilter) {
  return API.get<PagedResult<ProductListItem>>(`/product?${productQuery(filter).toString()}`).then((response) => response.data);
}

export function bulkUpdateProducts(request: ProductBulkRequest) {
  return API.post<ProductBulkResult>("/product/bulk", request).then((response) => response.data);
}

export function getProduct(id: string) {
  return API.get<Product>(`/product/${id}`).then((response) => response.data);
}

export function createProduct(request: ProductSave) {
  return API.post<Product>("/product", request).then((response) => response.data);
}

export type ProductQuickAddSave = {
  industryData?: IndustryData | null;
  variantIndustryData?: IndustryData | null;
  name: string;
  categoryId: string;
  brandId: string | null;
  newBrandName: string | null;
  sku: string | null;
  barcode: string | null;
  plu: string | null;
  sellPriceIncTax: number;
  taxClassId: string;
  costExTax: number | null;
  onlinePriceIncTax: number | null;
  memberPriceIncTax: number | null;
  memberGroupId: string | null;
  sellingUnitId: string | null;
  netContent: number | null;
  netContentUnitId: string | null;
  openingQuantity: number | null;
  locationId: string | null;
  areaId: string | null;
  lotCode: string | null;
  dateType: string | null;
  expiryDate: string | null;
};

export type ProductQuickAddResult = {
  productId: string;
  variantId: string;
  name: string;
  sku: string;
  adjustmentId: string | null;
  adjustmentNumber: string | null;
};

export function quickAddProduct(request: ProductQuickAddSave) {
  return API.post<ProductQuickAddResult>("/product/quick", request).then((response) => response.data);
}

export type ProductSuggestionRequest = {
  name: string;
  barcode: string | null;
};

export type ProductSuggestion = {
  categoryId: string | null;
  categoryName: string | null;
  brandId: string | null;
  brandName: string | null;
  newBrandName: string | null;
  taxClassId: string | null;
  sellingUnitId: string | null;
  itemType: string | null;
  netContent: number | null;
  netContentUnitId: string | null;
  shortDescription: string | null;
  description: string | null;
  searchTerms: string | null;
  tags: string[];
  productIndustryData: IndustryData;
  variantIndustryData: IndustryData;
  sources: Record<string, string>;
  needsCheck: string[];
  matchedProductName: string | null;
  aiUsed: boolean;
  message: string | null;
};

export function suggestProduct(request: ProductSuggestionRequest) {
  return API.post<ProductSuggestion>("/product-suggestion", request).then((response) => response.data);
}

export function updateProduct(id: string, request: ProductSave) {
  return API.put<Product>(`/product/${id}`, request).then((response) => response.data);
}

export function deleteProduct(id: string) {
  return API.delete(`/product/${id}`).then((response) => response.data);
}

export function searchSkus(searchKeywords: string) {
  const params = new URLSearchParams();
  if (searchKeywords) {
    params.set("searchKeywords", searchKeywords);
  }
  return API.get<SkuOption[]>(`/product/lookup?${params.toString()}`).then((response) => response.data);
}

export function getVariant(productId: string, id: string) {
  return API.get<Variant>(`/product/${productId}/variant/${id}`).then((response) => response.data);
}

export function createVariant(productId: string, request: VariantSave) {
  return API.post<Variant>(`/product/${productId}/variant`, request).then((response) => response.data);
}

export function updateVariant(productId: string, id: string, request: VariantSave) {
  return API.put<Variant>(`/product/${productId}/variant/${id}`, request).then((response) => response.data);
}

export function deleteVariant(productId: string, id: string) {
  return API.delete(`/product/${productId}/variant/${id}`).then((response) => response.data);
}
