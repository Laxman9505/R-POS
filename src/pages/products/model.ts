import type { TabItem } from "../../components/ui";
import { FEATURE_MAP, filterById, OPEN_ACCESS, type FeatureAccess } from "../../constants/featureMap";
import { primaryLocationId, type IndustryFieldDefinition, type IndustryFieldLevel, type LocationGroupOption, type ProductFormData, type UnitOption, type UnitPriceBasisOption } from "../../services/formDataApi";
import type {
  IndustryData,
  Product,
  ProductImage,
  ProductImageRecord,
  ProductQuickAddSave,
  ProductSave,
  ProductSuggestion,
  Variant,
  VariantSave,
} from "../../services/productApi";

export const CLASSIFICATIONS = [
  { value: "standard", label: "Standard" },
  { value: "variant", label: "Variant" },
  { value: "composite", label: "Composite" },
] as const;

export const PRICE_MODES = [
  { value: "fixed", label: "Fixed price" },
  { value: "markup", label: "Markup on cost" },
] as const;

export const SERIAL_MODES = [
  { value: "disabled", label: "Disabled" },
  { value: "optional", label: "Optional" },
  { value: "required", label: "Required" },
] as const;

export const SHOP_REPLENISH = [
  { value: "reorder", label: "Reorder point" },
  { value: "min_max", label: "Minimum and maximum" },
] as const;

export function classificationLabel(value: string) {
  return CLASSIFICATIONS.find((item) => item.value === value)?.label || value;
}

export type ImageDraft = {
  key: string;
  url: string;
  fileKey: string;
  imageBase64: string;
  fileName: string;
  preview: string;
  sortOrder: string;
};

export const MAX_PICTURES = 20;
export type AttributeDraft = { key: string; name: string; createsVariants: boolean; values: string[]; savedValues: string[]; nextValue: string };
export type BarcodeDraft = { key: string; code: string; barcodeTypeId: string; isPrimary: boolean; isEnabled: boolean; unitName: string };
export type UnitDraft = {
  key: string;
  unitId: string;
  name: string;
  baseQuantity: string;
  isPurchaseUnit: boolean;
  isSellUnit: boolean;
  sellPriceIncTax: string;
  supplierCostExTax: string;
};
export type IndustryDraft = Record<string, string | boolean | string[]>;
export type FoodDraft = {
  enabled: boolean;
  minReceivingShelfLifeDays: string;
  allergens: string;
  ingredients: string;
  nutritionReference: string;
  originStatement: string;
  australianContentPercent: string;
  healthStarRating: string;
  dietary: string[];
  storageCondition: string;
  storageTemperature: string;
};
export type ScaleDraft = {
  enabled: boolean;
  tareKg: string;
  labelBarcode: string;
  useByAfterPackingDays: string;
  gradeClaim: string;
  labelSize: string;
  allowAiScaleLookup: boolean;
};
export type ComplianceDraft = {
  enabled: boolean;
  isDangerousGoods: boolean;
  unNumber: string;
  dangerousGoodsClass: string;
  sdsUrl: string;
  containerDepositEligible: boolean;
  containerDepositValue: string;
  poisonSchedule: string;
};
export type OfferDraft = {
  key: string;
  supplierId: string;
  isDefault: boolean;
  supplierSku: string;
  supplierSku2: string;
  buyPriceExTax: string;
  leadTimeDays: string;
  notes: string;
  isEnabled: boolean;
  minimumOrderQuantity: string;
  orderMultiple: string;
  purchaseUnitName: string;
};
export type PriceDraft = {
  key: string;
  customerGroupId: string;
  channelId: string;
  priceIncTax: string;
  startsOn: string;
  endsOn: string;
  minimumQuantity: string;
  maximumQuantity: string;
  quantityMultiple: string;
};
export type ShopDraft = {
  key: string;
  locationId: string;
  replenishmentMethod: string;
  reorderPoint: string;
  reorderQuantity: string;
  minimumStock: string;
  maximumStock: string;
  safetyStock: string;
  presentationMinimum: string;
  shelfCapacity: string;
};
export type ChoiceDraft = { attributeId: string; attributeValueId: string };
export type KitLineDraft = { key: string; componentVariantId: string; label: string; quantity: string };
export type PackDraft = { enabled: boolean; innerVariantId: string; label: string; amount: string };

export type ProductForm = {
  name: string;
  description: string;
  styleCode: string;
  classification: string;
  brandId: string;
  categoryId: string;
  trackStock: boolean;
  rangeMode: string;
  locationIds: string[];
  locationGroupIds: string[];
  handle: string;
  salesAccountCode: string;
  purchaseAccountCode: string;
  status: string;
  itemType: string;
  collection: string;
  videoUrl: string;
  seoTitle: string;
  seoDescription: string;
  searchTerms: string;
  countryOfOriginId: string;
  markdownPolicy: string;
  negativeStockAllowed: boolean;
  trackBatches: boolean;
  ageRestricted: boolean;
  minimumAge: string;
  warrantyMonths: string;
  returnPolicy: string;
  hsCode: string;
  customsDescription: string;
  exportRestricted: boolean;
  onlineStockRule: string;
  oversellRule: string;
  onlineMinimumQuantity: string;
  purchaseLimit: string;
  publishToMarketplaces: boolean;
  shopifySync: boolean;
  clickAndCollect: boolean;
  localDelivery: boolean;
  parcelShipping: boolean;
  allowSubstitutions: boolean;
  ownership: string;
  changeApproval: string;
  requireChangeReason: boolean;
  effectiveFrom: string;
  effectiveTo: string;
  costCentre: string;
  industry: IndustryDraft;
  food: FoodDraft;
  scale: ScaleDraft;
  compliance: ComplianceDraft;
  tags: string[];
  nextTag: string;
  images: ImageDraft[];
};

export type SkuForm = {
  sku: string;
  shortDescription: string;
  sellPriceIncTax: string;
  priceMode: string;
  markupTargetPercent: string;
  averageCostExTax: string;
  hasStockHistory: boolean;
  directCostExTax: string;
  rrpIncTax: string;
  taxClassId: string;
  discountRuleId: string;
  weight: string;
  weightUnitId: string;
  length: string;
  width: string;
  height: string;
  dimensionUnitId: string;
  isActive: boolean;
  sellInStore: boolean;
  sellOnline: boolean;
  serialCapture: string;
  plu: string;
  sellingUnitId: string;
  netContent: string;
  netContentUnitId: string;
  unitPriceBasis: string;
  compareAtPriceIncTax: string;
  minimumMarginPercent: string;
  franchisePriceExTax: string;
  catchWeight: boolean;
  casesPerLayer: string;
  layersPerPallet: string;
  serialPattern: string;
  rfidTagged: boolean;
  rfidScheme: string;
  industry: IndustryDraft;
  units: UnitDraft[];
  barcodes: BarcodeDraft[];
  offers: OfferDraft[];
  images: ImageDraft[];
  prices: PriceDraft[];
  shops: ShopDraft[];
  choices: ChoiceDraft[];
  kit: KitLineDraft[];
  pack: PackDraft;
};

export function lineKey() {
  return crypto.randomUUID();
}

export const emptyProduct = (): ProductForm => ({
  name: "",
  description: "",
  styleCode: "",
  classification: "standard",
  brandId: "",
  categoryId: "",
  trackStock: true,
  rangeMode: "all",
  locationIds: [],
  locationGroupIds: [],
  handle: "",
  salesAccountCode: "",
  purchaseAccountCode: "",
  status: "active",
  itemType: "standard",
  collection: "",
  videoUrl: "",
  seoTitle: "",
  seoDescription: "",
  searchTerms: "",
  countryOfOriginId: "",
  markdownPolicy: "",
  negativeStockAllowed: false,
  trackBatches: false,
  ageRestricted: false,
  minimumAge: "",
  warrantyMonths: "",
  returnPolicy: "standard",
  hsCode: "",
  customsDescription: "",
  exportRestricted: false,
  onlineStockRule: "network_stock",
  oversellRule: "show_out_of_stock",
  onlineMinimumQuantity: "",
  purchaseLimit: "",
  publishToMarketplaces: false,
  shopifySync: false,
  clickAndCollect: false,
  localDelivery: false,
  parcelShipping: false,
  allowSubstitutions: false,
  ownership: "business",
  changeApproval: "none",
  requireChangeReason: false,
  effectiveFrom: "",
  effectiveTo: "",
  costCentre: "",
  industry: {},
  food: emptyFood(),
  scale: emptyScale(),
  compliance: emptyCompliance(),
  tags: [],
  nextTag: "",
  images: [],
});

export const emptyFood = (): FoodDraft => ({
  enabled: false,
  minReceivingShelfLifeDays: "",
  allergens: "",
  ingredients: "",
  nutritionReference: "",
  originStatement: "",
  australianContentPercent: "",
  healthStarRating: "",
  dietary: [],
  storageCondition: "",
  storageTemperature: "",
});

export const emptyScale = (): ScaleDraft => ({
  enabled: false,
  tareKg: "",
  labelBarcode: "plu_price",
  useByAfterPackingDays: "",
  gradeClaim: "",
  labelSize: "standard_58x80",
  allowAiScaleLookup: false,
});

export const emptyCompliance = (): ComplianceDraft => ({
  enabled: false,
  isDangerousGoods: false,
  unNumber: "",
  dangerousGoodsClass: "",
  sdsUrl: "",
  containerDepositEligible: false,
  containerDepositValue: "",
  poisonSchedule: "",
});

export const emptyUnit = (): UnitDraft => ({
  key: lineKey(),
  unitId: "",
  name: "",
  baseQuantity: "",
  isPurchaseUnit: true,
  isSellUnit: false,
  sellPriceIncTax: "",
  supplierCostExTax: "",
});

export const emptySku = (): SkuForm => ({
  sku: "",
  shortDescription: "",
  sellPriceIncTax: "",
  priceMode: "fixed",
  markupTargetPercent: "",
  averageCostExTax: "0",
  hasStockHistory: false,
  directCostExTax: "0",
  rrpIncTax: "",
  taxClassId: "",
  discountRuleId: "",
  weight: "",
  weightUnitId: "",
  length: "",
  width: "",
  height: "",
  dimensionUnitId: "",
  isActive: true,
  sellInStore: true,
  sellOnline: true,
  serialCapture: "disabled",
  plu: "",
  sellingUnitId: "",
  netContent: "",
  netContentUnitId: "",
  unitPriceBasis: "",
  compareAtPriceIncTax: "",
  minimumMarginPercent: "",
  franchisePriceExTax: "",
  catchWeight: false,
  casesPerLayer: "",
  layersPerPallet: "",
  serialPattern: "",
  rfidTagged: false,
  rfidScheme: "",
  industry: {},
  units: [],
  barcodes: [],
  offers: [],
  images: [],
  prices: [],
  shops: [],
  choices: [],
  kit: [],
  pack: { enabled: false, innerVariantId: "", label: "", amount: "" },
});

export function productFromRecord(record: Product): ProductForm {
  return {
    name: record.name,
    description: record.description || "",
    styleCode: record.styleCode || "",
    classification: record.classification,
    brandId: record.brandId || "",
    categoryId: record.categoryId,
    trackStock: record.trackStock,
    rangeMode: record.rangeMode,
    locationIds: record.locationIds,
    locationGroupIds: record.locationGroupIds,
    handle: record.handle || "",
    salesAccountCode: record.salesAccountCode || "",
    purchaseAccountCode: record.purchaseAccountCode || "",
    status: record.status,
    itemType: record.itemType,
    collection: record.collection || "",
    videoUrl: record.videoUrl || "",
    seoTitle: record.seoTitle || "",
    seoDescription: record.seoDescription || "",
    searchTerms: record.searchTerms || "",
    countryOfOriginId: record.countryOfOriginId || "",
    markdownPolicy: record.markdownPolicy || "",
    negativeStockAllowed: record.negativeStockAllowed,
    trackBatches: record.trackBatches,
    ageRestricted: record.ageRestricted,
    minimumAge: text(record.minimumAge),
    warrantyMonths: text(record.warrantyMonths),
    returnPolicy: record.returnPolicy,
    hsCode: record.hsCode || "",
    customsDescription: record.customsDescription || "",
    exportRestricted: record.exportRestricted,
    onlineStockRule: record.onlineStockRule,
    oversellRule: record.oversellRule,
    onlineMinimumQuantity: text(record.onlineMinimumQuantity),
    purchaseLimit: text(record.purchaseLimit),
    publishToMarketplaces: record.publishToMarketplaces,
    shopifySync: record.shopifySync,
    clickAndCollect: record.clickAndCollect,
    localDelivery: record.localDelivery,
    parcelShipping: record.parcelShipping,
    allowSubstitutions: record.allowSubstitutions,
    ownership: record.ownership,
    changeApproval: record.changeApproval,
    requireChangeReason: record.requireChangeReason,
    effectiveFrom: dateInput(record.effectiveFrom),
    effectiveTo: dateInput(record.effectiveTo),
    costCentre: record.costCentre || "",
    industry: industryDraftFromRecord(record.industryData),
    food: record.foodInfo
      ? {
          enabled: true,
          minReceivingShelfLifeDays: text(record.foodInfo.minReceivingShelfLifeDays),
          allergens: record.foodInfo.allergens || "",
          ingredients: record.foodInfo.ingredients || "",
          nutritionReference: record.foodInfo.nutritionReference || "",
          originStatement: record.foodInfo.originStatement || "",
          australianContentPercent: text(record.foodInfo.australianContentPercent),
          healthStarRating: text(record.foodInfo.healthStarRating),
          dietary: record.foodInfo.dietary,
          storageCondition: record.foodInfo.storageCondition || "",
          storageTemperature: record.foodInfo.storageTemperature || "",
        }
      : emptyFood(),
    scale: record.scaleSetting
      ? {
          enabled: true,
          tareKg: text(record.scaleSetting.tareKg),
          labelBarcode: record.scaleSetting.labelBarcode,
          useByAfterPackingDays: text(record.scaleSetting.useByAfterPackingDays),
          gradeClaim: record.scaleSetting.gradeClaim || "",
          labelSize: record.scaleSetting.labelSize,
          allowAiScaleLookup: record.scaleSetting.allowAiScaleLookup,
        }
      : emptyScale(),
    compliance: record.compliance
      ? {
          enabled: true,
          isDangerousGoods: record.compliance.isDangerousGoods,
          unNumber: record.compliance.unNumber || "",
          dangerousGoodsClass: record.compliance.dangerousGoodsClass || "",
          sdsUrl: record.compliance.sdsUrl || "",
          containerDepositEligible: record.compliance.containerDepositEligible,
          containerDepositValue: text(record.compliance.containerDepositValue),
          poisonSchedule: record.compliance.poisonSchedule || "",
        }
      : emptyCompliance(),
    tags: record.tags.map((tag) => tag.name),
    nextTag: "",
    images: record.images.map(imageDraftFromRecord),
  };
}

export function attributesFromFormData(data: ProductFormData): AttributeDraft[] {
  return data.attributes.map((attribute) => ({
    key: attribute.id,
    name: attribute.name,
    createsVariants: attribute.createsVariants,
    values: attribute.values.map((value) => value.value),
    savedValues: attribute.values.map((value) => value.value),
    nextValue: "",
  }));
}

export function skuFromRecord(record: Variant): SkuForm {
  return {
    sku: record.sku,
    shortDescription: record.shortDescription,
    sellPriceIncTax: String(record.sellPriceIncTax),
    priceMode: record.priceMode,
    markupTargetPercent: record.markupTargetPercent == null ? "" : String(record.markupTargetPercent),
    averageCostExTax: String(record.averageCostExTax),
    hasStockHistory: record.hasStockHistory,
    directCostExTax: String(record.directCostExTax),
    rrpIncTax: record.rrpIncTax == null ? "" : String(record.rrpIncTax),
    taxClassId: record.taxClassId,
    discountRuleId: record.discountRuleId || "",
    weight: record.weight == null ? "" : String(record.weight),
    weightUnitId: record.weightUnitId || "",
    length: record.length == null ? "" : String(record.length),
    width: record.width == null ? "" : String(record.width),
    height: record.height == null ? "" : String(record.height),
    dimensionUnitId: record.dimensionUnitId || "",
    isActive: record.isActive,
    sellInStore: record.sellInStore,
    sellOnline: record.sellOnline,
    serialCapture: record.serialCapture,
    plu: record.plu || "",
    sellingUnitId: record.sellingUnitId,
    netContent: text(record.netContent),
    netContentUnitId: record.netContentUnitId || "",
    unitPriceBasis: record.unitPriceBasis || "",
    compareAtPriceIncTax: text(record.compareAtPriceIncTax),
    minimumMarginPercent: text(record.minimumMarginPercent),
    franchisePriceExTax: text(record.franchisePriceExTax),
    catchWeight: record.catchWeight,
    casesPerLayer: text(record.casesPerLayer),
    layersPerPallet: text(record.layersPerPallet),
    serialPattern: record.serialPattern || "",
    rfidTagged: record.rfidTagged,
    rfidScheme: record.rfidScheme || "",
    industry: industryDraftFromRecord(record.industryData),
    units: record.units.map((unit) => ({
      key: unit.id,
      unitId: unit.unitId,
      name: unit.name,
      baseQuantity: String(unit.baseQuantity),
      isPurchaseUnit: unit.isPurchaseUnit,
      isSellUnit: unit.isSellUnit,
      sellPriceIncTax: text(unit.sellPriceIncTax),
      supplierCostExTax: text(unit.supplierCostExTax),
    })),
    barcodes: record.barcodes.map((item) => ({
      key: item.id,
      code: item.code,
      barcodeTypeId: item.barcodeTypeId,
      isPrimary: item.isPrimary,
      isEnabled: item.isEnabled,
      unitName: item.unitName || "",
    })),
    offers: record.supplierOffers.map((item) => ({
      key: item.id,
      supplierId: item.supplierId,
      isDefault: item.isDefault,
      supplierSku: item.supplierSku,
      supplierSku2: item.supplierSku2 || "",
      buyPriceExTax: String(item.buyPriceExTax),
      leadTimeDays: String(item.leadTimeDays),
      notes: item.notes || "",
      isEnabled: item.isEnabled,
      minimumOrderQuantity: text(item.minimumOrderQuantity),
      orderMultiple: text(item.orderMultiple),
      purchaseUnitName: item.purchaseUnitName || "",
    })),
    images: record.images.map(imageDraftFromRecord),
    prices: record.prices.map((item) => ({
      key: item.id,
      customerGroupId: item.customerGroupId || "",
      channelId: item.channelId || "",
      priceIncTax: String(item.priceIncTax),
      startsOn: dateInput(item.startsOn),
      endsOn: dateInput(item.endsOn),
      minimumQuantity: item.minimumQuantity == null ? "" : String(item.minimumQuantity),
      maximumQuantity: item.maximumQuantity == null ? "" : String(item.maximumQuantity),
      quantityMultiple: text(item.quantityMultiple),
    })),
    shops: record.locations.map((item) => ({
      key: item.id,
      locationId: item.locationId,
      replenishmentMethod: item.replenishmentMethod,
      reorderPoint: item.reorderPoint == null ? "" : String(item.reorderPoint),
      reorderQuantity: item.reorderQuantity == null ? "" : String(item.reorderQuantity),
      minimumStock: item.minimumStock == null ? "" : String(item.minimumStock),
      maximumStock: item.maximumStock == null ? "" : String(item.maximumStock),
      safetyStock: text(item.safetyStock),
      presentationMinimum: text(item.presentationMinimum),
      shelfCapacity: text(item.shelfCapacity),
    })),
    choices: record.attributes.map((item) => ({ attributeId: item.attributeId, attributeValueId: item.attributeValueId })),
    kit: record.components.map((item) => ({
      key: item.id,
      componentVariantId: item.componentVariantId,
      label: `${item.sku} · ${item.name}`,
      quantity: String(item.quantity),
    })),
    pack: record.pack
      ? {
          enabled: true,
          innerVariantId: record.pack.innerVariantId,
          label: `${record.pack.sku} · ${record.pack.name}`,
          amount: String(record.pack.amount),
        }
      : { enabled: false, innerVariantId: "", label: "", amount: "" },
  };
}

export const WEIGHED_ITEM_TYPES = ["weighted", "variable_price_barcode"];

const PRODUCT_TRAIL: TabItem[] = [
  { id: "industry", label: "Industry details" },
  { id: "traceability", label: "Batch & traceability" },
];

const PRODUCT_TAIL: TabItem[] = [
  { id: "online", label: "Online & shipping" },
  { id: "governance", label: "Governance" },
];

export type TabContext = {
  access: FeatureAccess;
  hasIndustryFields: boolean;
};

const OPEN_CONTEXT: TabContext = { access: OPEN_ACCESS, hasIndustryFields: true };

function applyTabMap(tabs: TabItem[], context: TabContext) {
  const allowed = filterById(context.access, FEATURE_MAP.products.tabs, tabs);
  return context.hasIndustryFields ? allowed : allowed.filter((tab) => tab.id !== "industry");
}

export function productTabs(classification: string, itemType = "standard", context: TabContext = OPEN_CONTEXT): TabItem[] {
  return applyTabMap(allProductTabs(classification, itemType), context);
}

function allProductTabs(classification: string, itemType: string): TabItem[] {
  const scale: TabItem[] = WEIGHED_ITEM_TYPES.includes(itemType) ? [{ id: "scale", label: "Scale & prepack" }] : [];
  if (classification === "variant") {
    return [
      { id: "details", label: "Details" },
      { id: "locations", label: "Locations" },
      { id: "attributes", label: "Attributes" },
      { id: "skus", label: "SKUs" },
      ...PRODUCT_TRAIL,
      ...scale,
      ...PRODUCT_TAIL,
    ];
  }
  if (classification === "composite") {
    return [{ id: "details", label: "Details" }, { id: "locations", label: "Locations" }, { id: "kit", label: "Kit" }, ...PRODUCT_TRAIL, ...scale, ...PRODUCT_TAIL];
  }
  return [
    { id: "details", label: "Details" },
    { id: "locations", label: "Locations" },
    { id: "item", label: "Item" },
    { id: "price", label: "Price" },
    { id: "cost", label: "Cost & suppliers" },
    { id: "stock", label: "Stock" },
    ...PRODUCT_TRAIL,
    ...scale,
    ...PRODUCT_TAIL,
  ];
}

export function skuTabs(classification: string, context: TabContext = OPEN_CONTEXT): TabItem[] {
  return applyTabMap(allSkuTabs(classification), context);
}

function allSkuTabs(classification: string): TabItem[] {
  const tabs: TabItem[] = [
    { id: "item", label: "Item" },
    { id: "price", label: "Price" },
    { id: "cost", label: "Cost & suppliers" },
    { id: "stock", label: "Stock" },
    { id: "industry", label: "Industry details" },
    { id: "traceability", label: "Batch & traceability" },
    { id: "online", label: "Shipping" },
  ];
  if (classification === "composite") {
    tabs.push({ id: "kit", label: "Kit" });
  }
  return tabs;
}

export const SHARED_TABS = ["industry", "traceability", "online"];

const FIELD_TAB: Record<string, string> = {
  name: "details",
  description: "details",
  styleCode: "details",
  classification: "details",
  brandId: "details",
  categoryId: "details",
  handle: "details",
  salesAccountCode: "governance",
  purchaseAccountCode: "governance",
  tags: "details",
  pictures: "details",
  attributes: "attributes",
  sku: "item",
  shortDescription: "item",
  choices: "item",
  barcodes: "item",
  skuPictures: "item",
  sellPriceIncTax: "price",
  priceMode: "price",
  markupTargetPercent: "price",
  rrpIncTax: "price",
  taxClassId: "price",
  discountRuleId: "price",
  prices: "price",
  averageCostExTax: "cost",
  directCostExTax: "cost",
  offers: "cost",
  outlet: "cost",
  serialCapture: "traceability",
  shops: "stock",
  rangeMode: "locations",
  locationIds: "locations",
  locationGroupIds: "locations",
  weight: "online",
  weightUnitId: "online",
  length: "online",
  width: "online",
  height: "online",
  dimensionUnitId: "online",
  pack: "cost",
  kit: "kit",
  status: "details",
  itemType: "details",
  collection: "details",
  videoUrl: "details",
  plu: "item",
  compareAtPriceIncTax: "price",
  minimumMarginPercent: "price",
  franchisePriceExTax: "price",
  netContent: "price",
  netContentUnitId: "price",
  unitPriceBasis: "price",
  units: "cost",
  casesPerLayer: "cost",
  layersPerPallet: "cost",
  sellingUnitId: "stock",
  catchWeight: "stock",
  industry: "industry",
  skuIndustry: "industry",
  countryOfOriginId: "traceability",
  food: "traceability",
  compliance: "traceability",
  serialPattern: "traceability",
  rfidScheme: "traceability",
  scale: "scale",
  seoTitle: "online",
  seoDescription: "online",
  searchTerms: "online",
  hsCode: "online",
  customsDescription: "online",
  onlineMinimumQuantity: "online",
  purchaseLimit: "online",
  minimumAge: "governance",
  warrantyMonths: "governance",
  effectiveTo: "governance",
  costCentre: "governance",
};

export function firstInvalidTab(errors: Record<string, string>, tabs: readonly TabItem[]) {
  for (const item of tabs) {
    if (Object.keys(errors).some((key) => FIELD_TAB[key] === item.id)) {
      return item.id;
    }
  }
  return tabs[0]?.id || "details";
}

export function firstInvalidMessage(errors: Record<string, string>, tab: string) {
  for (const [key, message] of Object.entries(errors)) {
    if (FIELD_TAB[key] === tab) {
      return message;
    }
  }
  return Object.values(errors)[0] || "Check the highlighted fields.";
}

export function focusForServerMessage(message: string, tabs: readonly TabItem[]) {
  const text = message.toLowerCase();
  if (text.includes("image")) {
    if (tabs.some((item) => item.id === "details")) {
      return { tab: "details", field: "pictures" };
    }
    if (tabs.some((item) => item.id === "item")) {
      return { tab: "item", field: "skuPictures" };
    }
  }
  const pairs: Array<[string, string, string]> = [
    ["industry field", "industry", "industry"],
    ["unit", "cost", "units"],
    ["plu", "item", "plu"],
    ["net content", "price", "netContent"],
    ["unit price", "price", "unitPriceBasis"],
    ["was price", "price", "compareAtPriceIncTax"],
    ["minimum margin", "price", "minimumMarginPercent"],
    ["franchise price", "price", "franchisePriceExTax"],
    ["catch weight", "stock", "catchWeight"],
    ["selling unit", "stock", "sellingUnitId"],
    ["pallet", "cost", "casesPerLayer"],
    ["layer", "cost", "layersPerPallet"],
    ["country", "traceability", "countryOfOriginId"],
    ["allergen", "traceability", "food"],
    ["ingredient", "traceability", "food"],
    ["health star", "traceability", "food"],
    ["australian", "traceability", "food"],
    ["origin", "traceability", "food"],
    ["storage", "traceability", "food"],
    ["dietary", "traceability", "food"],
    ["un number", "traceability", "compliance"],
    ["dangerous goods", "traceability", "compliance"],
    ["container deposit", "traceability", "compliance"],
    ["poison", "traceability", "compliance"],
    ["safety data", "traceability", "compliance"],
    ["rfid", "traceability", "rfidScheme"],
    ["serial number pattern", "traceability", "serialPattern"],
    ["scale", "scale", "scale"],
    ["tare", "scale", "scale"],
    ["label", "scale", "scale"],
    ["seo", "online", "seoTitle"],
    ["search terms", "online", "searchTerms"],
    ["hs code", "online", "hsCode"],
    ["customs", "online", "customsDescription"],
    ["online", "online", "onlineMinimumQuantity"],
    ["purchase limit", "online", "purchaseLimit"],
    ["minimum age", "governance", "minimumAge"],
    ["age-restricted", "governance", "minimumAge"],
    ["warranty", "governance", "warrantyMonths"],
    ["sellable", "governance", "effectiveTo"],
    ["cost centre", "governance", "costCentre"],
    ["status", "details", "status"],
    ["item type", "details", "itemType"],
    ["collection", "details", "collection"],
    ["video", "details", "videoUrl"],
    ["supplier", "cost", "offers"],
    ["buy price", "cost", "offers"],
    ["average cost", "cost", "averageCostExTax"],
    ["direct cost", "cost", "directCostExTax"],
    ["special price", "price", "prices"],
    ["markup", "price", "markupTargetPercent"],
    ["discount", "price", "discountRuleId"],
    ["tax class", "price", "taxClassId"],
    ["price", "price", "sellPriceIncTax"],
    ["barcode", "item", "barcodes"],
    ["receipt", "item", "shortDescription"],
    ["sku", "item", "sku"],
    ["weight unit", "online", "weightUnitId"],
    ["weight", "online", "weight"],
    ["dimension", "online", "dimensionUnitId"],
    ["length", "online", "length"],
    ["width", "online", "width"],
    ["height", "online", "height"],
    ["locations from your business", "locations", "locationIds"],
    ["store groups from your business", "locations", "locationIds"],
    ["do not sell this product", "locations", "locationIds"],
    ["where this product is sold", "locations", "rangeMode"],
    ["bin", "stock", "shops"],
    ["each shop", "stock", "shops"],
    ["serial", "traceability", "serialCapture"],
    ["pack", "cost", "pack"],
    ["kit", "kit", "kit"],
    ["attribute", "attributes", "attributes"],
    ["tag", "details", "tags"],
    ["web address", "details", "handle"],
    ["category", "details", "categoryId"],
    ["brand", "details", "brandId"],
    ["product name", "details", "name"],
    ["item code", "details", "styleCode"],
  ];
  for (const [needle, tab, field] of pairs) {
    if (text.includes(needle) && tabs.some((item) => item.id === tab)) {
      return { tab, field };
    }
  }
  return { tab: "", field: "" };
}

export function revealFormError() {
  window.setTimeout(() => {
    document.querySelector(".editor-panel .field-error")?.scrollIntoView({ block: "center" });
  }, 100);
}

export function buildProduct(form: ProductForm, attributes: AttributeDraft[], industryFields: IndustryFieldDefinition[] = []) {
  const errors: Record<string, string> = {};
  const name = form.name.trim();
  if (!name) {
    errors.name = "Product name is required.";
  } else if (name.length > 200) {
    errors.name = "Product name is too long.";
  }
  if (form.description.trim().length > 8000) {
    errors.description = "The description is too long.";
  }
  if (form.styleCode.trim().length > 100) {
    errors.styleCode = "The item code is too long.";
  }
  if (!CLASSIFICATIONS.some((item) => item.value === form.classification)) {
    errors.classification = "Choose a standard, variant, or composite product.";
  }
  if (!form.categoryId) {
    errors.categoryId = "Select a category.";
  }
  if (form.handle.trim().length > 200) {
    errors.handle = "The web address is too long.";
  }
  if (form.salesAccountCode.trim().length > 50) {
    errors.salesAccountCode = "The sales account is too long.";
  }
  if (form.purchaseAccountCode.trim().length > 50) {
    errors.purchaseAccountCode = "The purchase account is too long.";
  }
  const tags = form.tags.map((tag) => tag.trim()).filter(Boolean);
  if (tags.some((tag) => tag.length > 100)) {
    errors.tags = "A tag name is too long.";
  }
  const images = buildImages(form.images, errors, "pictures");
  if (form.rangeMode === "all_except" && form.locationIds.length === 0 && form.locationGroupIds.length === 0) {
    errors.locationIds = "Choose the locations or store groups that do not sell this product.";
  }

  const attributeSaves = form.classification === "variant" ? attributes.filter((item) => item.name.trim() || item.values.length > 0) : [];
  attributeSaves.forEach((item) => {
    if (!item.name.trim()) {
      errors.attributes = "An attribute needs a name.";
    } else if (item.name.trim().length > 100 || item.values.some((value) => value.trim().length > 100)) {
      errors.attributes = "An attribute name or choice is too long.";
    }
  });

  limit(form.collection, 120, "The collection name is too long.", errors, "collection");
  limit(form.videoUrl, 500, "The video address is too long.", errors, "videoUrl");
  limit(form.seoTitle, 70, "The SEO title is too long.", errors, "seoTitle");
  limit(form.seoDescription, 320, "The SEO description is too long.", errors, "seoDescription");
  limit(form.searchTerms, 1000, "The search terms are too long.", errors, "searchTerms");
  limit(form.hsCode, 20, "The HS code is too long.", errors, "hsCode");
  limit(form.customsDescription, 200, "The customs description is too long.", errors, "customsDescription");
  limit(form.costCentre, 40, "The cost centre is too long.", errors, "costCentre");
  if (form.ageRestricted && !form.minimumAge) {
    errors.minimumAge = "Choose the minimum age for this age-restricted item.";
  }
  const warrantyMonths = optionalWhole(form.warrantyMonths, "Warranty months", 600, errors, "warrantyMonths");
  if (form.effectiveFrom && form.effectiveTo && form.effectiveTo < form.effectiveFrom) {
    errors.effectiveTo = "The sellable-until date is before the sellable-from date.";
  }
  const onlineMinimumQuantity = optionalQuantity(form.onlineMinimumQuantity, "Minimum online quantity", errors, "onlineMinimumQuantity");
  const purchaseLimit = optionalQuantity(form.purchaseLimit, "Purchase limit", errors, "purchaseLimit");
  const industryData = buildIndustryData(form.industry, industryFields, "product", errors, "industry");
  const foodInfo = buildFood(form.food, errors);
  const compliance = buildCompliance(form.compliance, errors);
  const scaleSetting = WEIGHED_ITEM_TYPES.includes(form.itemType) ? buildScale(form.scale, errors) : null;

  const request: ProductSave = {
    name,
    description: blank(form.description),
    styleCode: blank(form.styleCode),
    classification: form.classification,
    brandId: form.brandId || null,
    categoryId: form.categoryId,
    trackStock: form.trackStock,
    rangeMode: form.rangeMode,
    locationIds: form.rangeMode === "all" ? [] : form.locationIds,
    locationGroupIds: form.rangeMode === "all" ? [] : form.locationGroupIds,
    handle: blank(form.handle),
    salesAccountCode: blank(form.salesAccountCode),
    purchaseAccountCode: blank(form.purchaseAccountCode),
    status: form.status,
    itemType: form.itemType,
    collection: blank(form.collection),
    videoUrl: blank(form.videoUrl),
    seoTitle: blank(form.seoTitle),
    seoDescription: blank(form.seoDescription),
    searchTerms: blank(form.searchTerms),
    countryOfOriginId: form.countryOfOriginId || null,
    markdownPolicy: form.markdownPolicy || null,
    negativeStockAllowed: form.negativeStockAllowed,
    trackBatches: form.trackBatches,
    ageRestricted: form.ageRestricted,
    minimumAge: form.ageRestricted && form.minimumAge ? Number(form.minimumAge) : null,
    warrantyMonths,
    returnPolicy: form.returnPolicy,
    hsCode: blank(form.hsCode),
    customsDescription: blank(form.customsDescription),
    exportRestricted: form.exportRestricted,
    onlineStockRule: form.onlineStockRule,
    oversellRule: form.oversellRule,
    onlineMinimumQuantity,
    purchaseLimit,
    publishToMarketplaces: form.publishToMarketplaces,
    shopifySync: form.shopifySync,
    clickAndCollect: form.clickAndCollect,
    localDelivery: form.localDelivery,
    parcelShipping: form.parcelShipping,
    allowSubstitutions: form.allowSubstitutions,
    ownership: form.ownership,
    changeApproval: form.changeApproval,
    requireChangeReason: form.requireChangeReason,
    effectiveFrom: form.effectiveFrom || null,
    effectiveTo: form.effectiveTo || null,
    costCentre: blank(form.costCentre),
    industryData,
    foodInfo,
    scaleSetting,
    compliance,
    tags,
    images,
    attributes: attributeSaves.map((item, index) => ({
      name: item.name.trim(),
      createsVariants: item.createsVariants,
      sortOrder: index,
      values: item.values.map((value, listOrder) => ({ value: value.trim(), listOrder })),
    })),
  };

  return { request, errors };
}

export function buildSku(form: SkuForm, selfId?: string, industryFields: IndustryFieldDefinition[] = [], catalogue: UnitCatalogue = { units: [], bases: [] }) {
  const errors: Record<string, string> = {};
  const sku = form.sku.trim();
  if (!sku) {
    errors.sku = "SKU is required.";
  } else if (sku.length > 100) {
    errors.sku = "SKU is too long.";
  }
  const shortDescription = form.shortDescription.trim();
  if (!shortDescription) {
    errors.shortDescription = "The receipt name is required.";
  } else if (shortDescription.length > 200) {
    errors.shortDescription = "The receipt name is too long.";
  }
  const sellPriceIncTax = money(form.sellPriceIncTax, "Price", errors, "sellPriceIncTax", true);
  if (!PRICE_MODES.some((item) => item.value === form.priceMode)) {
    errors.priceMode = "Choose a fixed price or a markup.";
  }
  let markupTargetPercent: number | null = null;
  if (form.priceMode === "markup") {
    markupTargetPercent = money(form.markupTargetPercent, "Markup", errors, "markupTargetPercent", true);
  }
  const averageCostExTax = cost(form.averageCostExTax, "Average cost", errors, "averageCostExTax");
  const directCostExTax = cost(form.directCostExTax, "Direct cost", errors, "directCostExTax");
  const rrpIncTax = optionalMoney(form.rrpIncTax, "RRP", errors, "rrpIncTax");
  if (!form.taxClassId) {
    errors.taxClassId = "Select a tax class.";
  }
  const weight = optionalQuantity(form.weight, "Weight", errors, "weight");
  if (weight != null && !form.weightUnitId) {
    errors.weightUnitId = "Select a weight unit.";
  }
  const length = optionalQuantity(form.length, "Length", errors, "length");
  const width = optionalQuantity(form.width, "Width", errors, "width");
  const height = optionalQuantity(form.height, "Height", errors, "height");
  if ((length != null || width != null || height != null) && !form.dimensionUnitId) {
    errors.dimensionUnitId = "Select a dimension unit.";
  }
  if (!SERIAL_MODES.some((item) => item.value === form.serialCapture)) {
    errors.serialCapture = "Choose disabled, optional, or required.";
  }

  if (form.barcodes.length > 0 && form.barcodes.filter((item) => item.isPrimary).length !== 1) {
    errors.barcodes = "Choose one primary barcode.";
  }
  const barcodeCodes = new Set<string>();
  form.barcodes.forEach((item) => {
    const code = item.code.trim();
    if (!code) {
      errors.barcodes = "A barcode needs a code.";
    } else if (!barcodeCodes.add(code.toLowerCase())) {
      errors.barcodes = "Each barcode on a SKU must be different.";
    }
    if (!item.barcodeTypeId) {
      errors.barcodes = "Select a barcode type.";
    }
  });

  if (form.offers.length > 0 && form.offers.filter((item) => item.isDefault).length !== 1) {
    errors.offers = "Choose one default supplier.";
  }
  const suppliers = new Set<string>();
  form.offers.forEach((item) => {
    if (!item.supplierId || !suppliers.add(item.supplierId)) {
      errors.offers = "Choose each supplier once.";
    }
    if (!item.supplierSku.trim()) {
      errors.offers = "The supplier SKU is required.";
    }
    if (item.leadTimeDays.trim() && !whole(item.leadTimeDays)) {
      errors.offers = "Lead time must be a whole number.";
    }
    cost(item.buyPriceExTax, "Buy price", errors, "offers");
  });

  const skuImages = buildImages(form.images, errors, "skuPictures");

  form.prices.forEach((item) => {
    const scoped = item.customerGroupId || item.channelId || item.startsOn || item.endsOn || item.minimumQuantity || item.maximumQuantity;
    if (!scoped) {
      errors.prices = "A special price must name a customer group, a channel, a date, or a quantity.";
    }
    if (item.startsOn && item.endsOn && item.endsOn < item.startsOn) {
      errors.prices = "The price end date is before the start date.";
    }
    money(item.priceIncTax, "Special price", errors, "prices", true);
  });

  const shops = new Set<string>();
  form.shops.forEach((shop) => {
    if (!shop.locationId || !shops.add(shop.locationId)) {
      errors.shops = "Choose each shop once.";
    }
  });

  const choiceIds = new Set<string>();
  form.choices.forEach((choice) => {
    if (choice.attributeValueId && !choiceIds.add(choice.attributeId)) {
      errors.choices = "Choose one value for each attribute.";
    }
  });

  const kitIds = new Set<string>();
  form.kit.forEach((line) => {
    if (!line.componentVariantId || line.componentVariantId === selfId || !kitIds.add(line.componentVariantId)) {
      errors.kit = "A kit cannot contain itself, and each SKU is listed once.";
    }
    const quantity = Number(line.quantity);
    if (!line.quantity.trim() || Number.isNaN(quantity) || quantity <= 0) {
      errors.kit = "Kit quantity must be greater than zero.";
    }
  });

  const plu = form.plu.trim();
  if (plu && !/^\d{4,5}$/.test(plu)) {
    errors.plu = "A PLU is four or five digits.";
  }
  const netContent = optionalQuantity(form.netContent, "Net content", errors, "netContent");
  const sellingUnitId = form.sellingUnitId || defaultUnitId(catalogue.units);
  const sellingUnit = unitById(catalogue.units, sellingUnitId);
  if (!sellingUnit) {
    errors.sellingUnitId = "Choose a selling unit.";
  }
  const contentUnit = unitById(catalogue.units, form.netContentUnitId);
  if (netContent != null && !contentUnit) {
    errors.netContentUnitId = "Choose the unit of the net content.";
  }
  if (form.unitPriceBasis && (netContent == null || !contentUnit)) {
    errors.unitPriceBasis = "Enter the net content before choosing a unit price basis.";
  } else if (form.unitPriceBasis && contentUnit && !basesForKind(catalogue.bases, contentUnit.kind).some((item) => item.value === form.unitPriceBasis)) {
    errors.unitPriceBasis = "The unit price basis does not match the net content unit.";
  }
  const compareAtPriceIncTax = optionalMoney(form.compareAtPriceIncTax, "Was price", errors, "compareAtPriceIncTax");
  const minimumMarginPercent = optionalQuantity(form.minimumMarginPercent, "Minimum margin", errors, "minimumMarginPercent");
  if (minimumMarginPercent != null && minimumMarginPercent > 100) {
    errors.minimumMarginPercent = "Minimum margin must be from 0 to 100.";
  }
  const franchisePriceExTax = optionalMoney(form.franchisePriceExTax, "Franchise price", errors, "franchisePriceExTax");
  if (form.catchWeight && sellingUnit?.kind !== WEIGHT) {
    errors.catchWeight = "Catch weight needs a selling unit measured by weight, such as kg.";
  }
  const casesPerLayer = optionalWhole(form.casesPerLayer, "Cases per layer", 1000, errors, "casesPerLayer");
  const layersPerPallet = optionalWhole(form.layersPerPallet, "Layers per pallet", 100, errors, "layersPerPallet");
  limit(form.serialPattern, 100, "The serial number pattern is too long.", errors, "serialPattern");
  limit(form.rfidScheme, 40, "The RFID scheme is too long.", errors, "rfidScheme");
  const units = buildUnits(form, errors, catalogue.units, sellingUnit);
  form.barcodes.forEach((item) => {
    if (item.unitName && !form.units.some((unit) => sameName(unit.name, item.unitName))) {
      errors.barcodes = "A barcode names a unit this SKU does not have.";
    }
  });
  form.units
    .filter((unit) => unit.isSellUnit && unit.name.trim())
    .forEach((unit) => {
      if (!form.barcodes.some((item) => sameName(item.unitName, unit.name))) {
        errors.units = `Add a barcode for ${unit.name.trim()} so the till can scan it.`;
      }
    });
  form.offers.forEach((item) => {
    if (item.purchaseUnitName) {
      const unit = form.units.find((entry) => sameName(entry.name, item.purchaseUnitName));
      if (!unit || !unit.isPurchaseUnit) {
        errors.offers = "A supplier offer must use one of this SKU's purchase units.";
      }
    }
    optionalQuantity(item.minimumOrderQuantity, "Supplier minimum order", errors, "offers");
    optionalQuantity(item.orderMultiple, "Supplier order multiple", errors, "offers");
  });
  form.prices.forEach((item) => optionalQuantity(item.quantityMultiple, "Quantity multiple", errors, "prices"));
  form.shops.forEach((shop) => {
    optionalQuantity(shop.safetyStock, "Safety stock", errors, "shops");
    optionalQuantity(shop.presentationMinimum, "Presentation minimum", errors, "shops");
    optionalQuantity(shop.shelfCapacity, "Shelf capacity", errors, "shops");
    if (shop.replenishmentMethod === "min_max" && shop.minimumStock.trim() && shop.maximumStock.trim() && Number(shop.maximumStock) < Number(shop.minimumStock)) {
      errors.shops = "Maximum stock cannot be below the minimum.";
    }
  });
  const industryData = buildIndustryData(form.industry, industryFields, "variant", errors, "skuIndustry");

  let pack: VariantSave["pack"] = null;
  if (form.pack.enabled) {
    if (!form.pack.innerVariantId || form.pack.innerVariantId === selfId) {
      errors.pack = "Choose a different SKU for the single inside the pack.";
    }
    const amount = Number(form.pack.amount);
    if (!form.pack.amount.trim() || Number.isNaN(amount) || amount <= 0) {
      errors.pack = "Pack quantity must be greater than zero.";
    }
    if (form.pack.innerVariantId) {
      pack = { innerVariantId: form.pack.innerVariantId, amount: Number.isNaN(amount) ? 0 : amount };
    }
  }

  const request: VariantSave = {
    sku,
    shortDescription,
    sellPriceIncTax,
    priceMode: form.priceMode,
    markupTargetPercent,
    averageCostExTax,
    directCostExTax,
    rrpIncTax,
    taxClassId: form.taxClassId,
    discountRuleId: form.discountRuleId || null,
    weight,
    weightUnitId: weight == null ? null : form.weightUnitId || null,
    length,
    width,
    height,
    dimensionUnitId: length == null && width == null && height == null ? null : form.dimensionUnitId || null,
    isActive: form.isActive,
    sellInStore: form.sellInStore,
    sellOnline: form.sellOnline,
    serialCapture: form.serialCapture,
    plu: plu || null,
    sellingUnitId: sellingUnitId || null,
    netContent,
    netContentUnitId: netContent == null ? null : form.netContentUnitId || null,
    unitPriceBasis: form.unitPriceBasis || null,
    compareAtPriceIncTax,
    minimumMarginPercent,
    franchisePriceExTax,
    catchWeight: form.catchWeight,
    casesPerLayer,
    layersPerPallet,
    serialPattern: blank(form.serialPattern),
    rfidTagged: form.rfidTagged,
    rfidScheme: form.rfidTagged ? blank(form.rfidScheme) : null,
    industryData,
    units,
    barcodes: form.barcodes.map((item) => ({
      code: item.code.trim(),
      barcodeTypeId: item.barcodeTypeId,
      isPrimary: item.isPrimary,
      isEnabled: item.isEnabled,
      unitName: item.unitName || null,
    })),
    supplierOffers: form.offers.map((item) => ({
      supplierId: item.supplierId,
      isDefault: item.isDefault,
      supplierSku: item.supplierSku.trim(),
      supplierSku2: blank(item.supplierSku2),
      buyPriceExTax: Number(item.buyPriceExTax || 0),
      leadTimeDays: Number(item.leadTimeDays || 0),
      notes: blank(item.notes),
      isEnabled: item.isEnabled,
      minimumOrderQuantity: optionalNumber(item.minimumOrderQuantity),
      orderMultiple: optionalNumber(item.orderMultiple),
      purchaseUnitName: item.purchaseUnitName || null,
    })),
    images: skuImages,
    prices: form.prices.map((item) => ({
      customerGroupId: item.customerGroupId || null,
      channelId: item.channelId || null,
      priceIncTax: Number(item.priceIncTax || 0),
      startsOn: item.startsOn || null,
      endsOn: item.endsOn || null,
      minimumQuantity: optionalNumber(item.minimumQuantity),
      maximumQuantity: optionalNumber(item.maximumQuantity),
      quantityMultiple: optionalNumber(item.quantityMultiple),
    })),
    locations: form.shops.map((shop) => ({
      locationId: shop.locationId,
      replenishmentMethod: shop.replenishmentMethod,
      reorderPoint: shop.replenishmentMethod === "reorder" ? optionalNumber(shop.reorderPoint) : null,
      reorderQuantity: shop.replenishmentMethod === "reorder" ? optionalNumber(shop.reorderQuantity) : null,
      minimumStock: shop.replenishmentMethod === "min_max" ? optionalNumber(shop.minimumStock) : null,
      maximumStock: shop.replenishmentMethod === "min_max" ? optionalNumber(shop.maximumStock) : null,
      safetyStock: optionalNumber(shop.safetyStock),
      presentationMinimum: optionalNumber(shop.presentationMinimum),
      shelfCapacity: optionalNumber(shop.shelfCapacity),
    })),
    attributes: form.choices
      .filter((choice) => choice.attributeId && choice.attributeValueId)
      .map((choice) => ({ attributeId: choice.attributeId, attributeValueId: choice.attributeValueId })),
    components: form.kit.map((line) => ({ componentVariantId: line.componentVariantId, quantity: Number(line.quantity || 0) })),
    pack,
  };

  return { request, errors };
}

export function moneyText(value: number | null | undefined) {
  if (value == null || Number.isNaN(value)) {
    return "—";
  }
  return `$${value.toFixed(2)}`;
}

export function priceExcludingTax(inc: string, rate: number) {
  const amount = Number(inc);
  if (!inc.trim() || Number.isNaN(amount)) {
    return null;
  }
  if (rate <= 0) {
    return amount;
  }
  return amount / (1 + rate);
}

export function quantityText(value: number | null | undefined) {
  if (value == null || Number.isNaN(value)) {
    return "—";
  }
  return String(value);
}

function blank(value: string) {
  const text = value.trim();
  return text ? text : null;
}

function whole(value: string) {
  return value.trim() === "" || /^\d+$/.test(value.trim());
}

function dateInput(value: string | null) {
  return value ? value.slice(0, 10) : "";
}

function optionalNumber(value: string) {
  const text = value.trim();
  if (!text) {
    return null;
  }
  const amount = Number(text);
  return Number.isNaN(amount) ? null : amount;
}

function money(value: string, name: string, errors: Record<string, string>, key: string, required: boolean) {
  const text = value.trim();
  if (!text) {
    if (required) {
      errors[key] = `${name} is required.`;
    }
    return 0;
  }
  const amount = Number(text);
  if (Number.isNaN(amount) || amount < 0) {
    errors[key] = `${name} cannot be negative.`;
    return 0;
  }
  return Math.round(amount * 100) / 100;
}

function optionalMoney(value: string, name: string, errors: Record<string, string>, key: string) {
  if (!value.trim()) {
    return null;
  }
  return money(value, name, errors, key, true);
}

function cost(value: string, name: string, errors: Record<string, string>, key: string) {
  const text = value.trim();
  if (!text) {
    return 0;
  }
  const amount = Number(text);
  if (Number.isNaN(amount) || amount < 0) {
    errors[key] = `${name} cannot be negative.`;
    return 0;
  }
  return Math.round(amount * 10000) / 10000;
}

function optionalQuantity(value: string, name: string, errors: Record<string, string>, key: string) {
  const text = value.trim();
  if (!text) {
    return null;
  }
  const amount = Number(text);
  if (Number.isNaN(amount) || amount < 0) {
    errors[key] = `${name} cannot be negative.`;
    return null;
  }
  return amount;
}

function text(value: number | string | null | undefined) {
  return value == null ? "" : String(value);
}

function limit(value: string, max: number, message: string, errors: Record<string, string>, key: string) {
  if (value.trim().length > max) {
    errors[key] = message;
  }
}

function sameName(left: string | null | undefined, right: string | null | undefined) {
  return (left || "").trim().toLowerCase() === (right || "").trim().toLowerCase() && Boolean((left || "").trim());
}

function optionalWhole(value: string, name: string, max: number, errors: Record<string, string>, key: string) {
  const trimmed = value.trim();
  if (!trimmed) {
    return null;
  }
  if (!/^\d+$/.test(trimmed) || Number(trimmed) > max) {
    errors[key] = `${name} must be a whole number from 0 to ${max}.`;
    return null;
  }
  return Number(trimmed);
}

export const WEIGHT = "weight";
export const PACK = "pack";

export type UnitCatalogue = { units: UnitOption[]; bases: UnitPriceBasisOption[] };

export function defaultUnitId(units: UnitOption[]) {
  return units.find((unit) => unit.isDefault)?.id || "";
}

export function unitCatalogue(data: ProductFormData): UnitCatalogue {
  return { units: data.units, bases: data.options.unitPriceBases };
}

export function unitById(units: UnitOption[], id: string | null | undefined) {
  return id ? units.find((unit) => unit.id === id) : undefined;
}

export function unitChoices(units: UnitOption[], currentId: string, keep: (unit: UnitOption) => boolean = () => true) {
  return units.filter((unit) => keep(unit) && (unit.isActive || unit.id === currentId)).map((unit) => ({ value: unit.id, label: unit.isActive ? `${unit.name} (${unit.symbol})` : `${unit.name} (${unit.symbol}, inactive)` }));
}

export function basesForKind(bases: UnitPriceBasisOption[], kind: string | undefined) {
  return kind ? bases.filter((item) => item.kind === kind) : [];
}

export function fixedQuantity(unit: UnitOption | undefined, selling: UnitOption | undefined) {
  if (!unit || !selling || unit.kind !== selling.kind || unit.kind === PACK || unit.factor == null || selling.factor == null || selling.factor <= 0) {
    return null;
  }
  return Math.round((unit.factor / selling.factor) * 1000) / 1000;
}

function buildUnits(form: SkuForm, errors: Record<string, string>, catalogue: UnitOption[], selling: UnitOption | undefined): VariantSave["units"] {
  const sellingName = selling?.name.toLowerCase() || "unit";
  const chosen = new Set<string>();
  const units = form.units.map((unit, index) => {
    const picked = unitById(catalogue, unit.unitId);
    const name = picked?.name || "";
    if (!picked) {
      errors.units = "Choose a unit for every pack.";
    } else if (picked.id === selling?.id) {
      errors.units = `${name} is this SKU's selling unit. Add the packs it is bought or sold in, for example Case.`;
    } else if (!chosen.add(picked.id)) {
      errors.units = `Unit ${name} is listed twice.`;
    }
    const fixed = fixedQuantity(picked, selling);
    const baseQuantity = fixed ?? Number(unit.baseQuantity);
    if (fixed === 0) {
      errors.units = `${name} is too small to sell or buy ${selling?.name || "this unit"} in.`;
    } else if (fixed == null && (!unit.baseQuantity.trim() || Number.isNaN(baseQuantity) || baseQuantity <= 0)) {
      errors.units = `Say how many ${sellingName} are in a ${name || "unit"}.`;
    }
    if (!unit.isPurchaseUnit && !unit.isSellUnit) {
      errors.units = `${name || "A unit"} must be bought, sold or both.`;
    }
    const sellPriceIncTax = unit.isSellUnit ? money(unit.sellPriceIncTax, `${name || "Unit"} price`, errors, "units", true) : null;
    const supplierCostExTax = unit.isPurchaseUnit && unit.supplierCostExTax.trim() ? cost(unit.supplierCostExTax, `${name || "Unit"} supplier cost`, errors, "units") : null;
    return {
      unitId: unit.unitId,
      baseQuantity: Number.isNaN(baseQuantity) ? 0 : baseQuantity,
      isPurchaseUnit: unit.isPurchaseUnit,
      isSellUnit: unit.isSellUnit,
      sellPriceIncTax,
      supplierCostExTax,
      sortOrder: index,
    };
  });
  return units;
}

function buildFood(food: FoodDraft, errors: Record<string, string>): ProductSave["foodInfo"] {
  if (!food.enabled) {
    return null;
  }
  limit(food.allergens, 500, "The allergen statement is too long.", errors, "food");
  limit(food.ingredients, 4000, "The ingredients are too long.", errors, "food");
  limit(food.nutritionReference, 500, "The nutrition reference is too long.", errors, "food");
  limit(food.storageTemperature, 20, "The storage temperature is too long.", errors, "food");
  let australianContentPercent: number | null = null;
  if (food.originStatement === "made_in_australia_pct") {
    australianContentPercent = optionalQuantity(food.australianContentPercent, "Australian ingredients", errors, "food");
    if (australianContentPercent == null || australianContentPercent > 100) {
      errors.food = "Enter the percentage of Australian ingredients, from 0 to 100.";
    }
  }
  const healthStarRating = optionalQuantity(food.healthStarRating, "Health Star Rating", errors, "food");
  if (healthStarRating != null && (healthStarRating < 0.5 || healthStarRating > 5 || (healthStarRating * 2) % 1 !== 0)) {
    errors.food = "Health Star Rating must be from 0.5 to 5 in half stars.";
  }
  return {
    minReceivingShelfLifeDays: optionalWhole(food.minReceivingShelfLifeDays, "Minimum receiving shelf life", 3650, errors, "food"),
    allergens: blank(food.allergens),
    ingredients: blank(food.ingredients),
    nutritionReference: blank(food.nutritionReference),
    originStatement: food.originStatement || null,
    australianContentPercent,
    healthStarRating,
    dietary: food.dietary,
    storageCondition: food.storageCondition || null,
    storageTemperature: blank(food.storageTemperature),
  };
}

function buildScale(scale: ScaleDraft, errors: Record<string, string>): ProductSave["scaleSetting"] {
  if (!scale.enabled) {
    return null;
  }
  limit(scale.gradeClaim, 120, "The grade or claim is too long.", errors, "scale");
  return {
    tareKg: optionalQuantity(scale.tareKg, "Packaging tare", errors, "scale"),
    labelBarcode: scale.labelBarcode,
    useByAfterPackingDays: optionalWhole(scale.useByAfterPackingDays, "Use-by after packing", 365, errors, "scale"),
    gradeClaim: blank(scale.gradeClaim),
    labelSize: scale.labelSize,
    allowAiScaleLookup: scale.allowAiScaleLookup,
  };
}

function buildCompliance(compliance: ComplianceDraft, errors: Record<string, string>): ProductSave["compliance"] {
  if (!compliance.enabled) {
    return null;
  }
  const unNumber = compliance.unNumber.trim().toUpperCase();
  if (unNumber && !/^(UN)?\d{4}$/.test(unNumber)) {
    errors.compliance = "Enter a UN number with four digits.";
  }
  limit(compliance.sdsUrl, 500, "The safety data sheet address is too long.", errors, "compliance");
  let containerDepositValue: number | null = null;
  if (compliance.containerDepositEligible) {
    containerDepositValue = optionalMoney(compliance.containerDepositValue, "Container deposit", errors, "compliance");
    if (containerDepositValue == null) {
      errors.compliance = "Enter the container deposit value.";
    }
  }
  return {
    isDangerousGoods: compliance.isDangerousGoods,
    unNumber: unNumber ? `UN${unNumber.replace(/^UN/, "")}` : null,
    dangerousGoodsClass: compliance.dangerousGoodsClass || null,
    sdsUrl: blank(compliance.sdsUrl),
    containerDepositEligible: compliance.containerDepositEligible,
    containerDepositValue,
    poisonSchedule: compliance.poisonSchedule || null,
  };
}

export function industryDraftFromRecord(data: IndustryData | null | undefined): IndustryDraft {
  const draft: IndustryDraft = {};
  Object.entries(data || {}).forEach(([key, value]) => {
    draft[key] = Array.isArray(value) || typeof value === "boolean" ? value : String(value);
  });
  return draft;
}

export function fieldsForLevel(fields: IndustryFieldDefinition[], level: IndustryFieldLevel, industryId?: string | null) {
  return fields.filter((field) => field.appliesTo === level && (!industryId || field.industryId === industryId));
}

export function businessIndustryFields(fields: IndustryFieldDefinition[], access: FeatureAccess) {
  return access.known && access.industryId ? fields.filter((field) => field.source === "custom" || field.industryId === access.industryId) : fields;
}

export function buildIndustryData(
  draft: IndustryDraft,
  fields: IndustryFieldDefinition[],
  level: IndustryFieldLevel,
  errors: Record<string, string>,
  errorKey: string,
): IndustryData {
  const result: IndustryData = {};
  fieldsForLevel(fields, level).forEach((field) => {
    const value = draft[field.key];
    if (field.dataType === "check") {
      if (value === true) {
        result[field.key] = true;
      }
      return;
    }
    if (field.dataType === "multiselect") {
      if (Array.isArray(value) && value.length > 0) {
        result[field.key] = value;
      }
      return;
    }
    const raw = typeof value === "string" ? value.trim() : "";
    if (!raw) {
      if (field.isRequired) {
        errors[errorKey] = `${field.label} is required.`;
      }
      return;
    }
    if (field.dataType === "number") {
      const amount = Number(raw);
      if (Number.isNaN(amount) || amount < 0) {
        errors[errorKey] = `${field.label} must be a number of zero or more.`;
        return;
      }
      result[field.key] = amount;
      return;
    }
    if (raw.length > (field.dataType === "textarea" ? 4000 : 500)) {
      errors[errorKey] = `${field.label} is too long.`;
      return;
    }
    result[field.key] = raw;
  });
  return result;
}

export function imageDraftFromRecord(image: ProductImageRecord): ImageDraft {
  return {
    key: image.id,
    url: image.fileKey ? "" : image.url,
    fileKey: image.fileKey || "",
    imageBase64: "",
    fileName: "",
    preview: image.fileKey ? image.url : "",
    sortOrder: String(image.sortOrder),
  };
}

function buildImages(drafts: ImageDraft[], errors: Record<string, string>, key: string): ProductImage[] {
  const kept = drafts.filter((image) => image.imageBase64 || image.fileKey || image.url.trim());
  if (kept.length > MAX_PICTURES) {
    errors[key] = `Add ${MAX_PICTURES} pictures or fewer.`;
  }
  return kept.map((image) => {
    const url = image.url.trim();
    if (!image.imageBase64 && !image.fileKey) {
      if (url.length > 2000) {
        errors[key] = "A picture address is too long.";
      } else if (!/^https?:\/\//i.test(url)) {
        errors[key] = "A picture address must start with http:// or https://.";
      }
    }
    if (!whole(image.sortOrder)) {
      errors[key] = "Picture order must be a whole number.";
    }
    return {
      url: image.imageBase64 || image.fileKey ? null : url,
      fileKey: image.imageBase64 ? null : image.fileKey || null,
      imageBase64: image.imageBase64 || null,
      fileName: image.imageBase64 ? image.fileName || "picture" : null,
      sortOrder: Number(image.sortOrder || 0),
    };
  });
}

export function sellingLocationIds(
  range: { rangeMode: string; locationIds: string[]; locationGroupIds: string[] },
  groups: readonly LocationGroupOption[],
  locations: readonly { id: string }[],
): string[] | null {
  if (range.rangeMode !== "only" && range.rangeMode !== "all_except") {
    return null;
  }
  const targeted = new Set(range.locationIds);
  groups.filter((group) => range.locationGroupIds.includes(group.id)).forEach((group) => group.locationIds.forEach((id) => targeted.add(id)));
  return locations.filter((location) => (range.rangeMode === "only" ? targeted.has(location.id) : !targeted.has(location.id))).map((location) => location.id);
}

export const NEW_BRAND = "new";

export type QuickAddForm = {
  name: string;
  categoryId: string;
  brandId: string;
  newBrandName: string;
  sku: string;
  barcode: string;
  plu: string;
  sellPriceIncTax: string;
  taxClassId: string;
  costExTax: string;
  sameOnlinePrice: boolean;
  onlinePriceIncTax: string;
  memberPriceIncTax: string;
  memberGroupId: string;
  sellingUnitId: string;
  netContent: string;
  netContentUnitId: string;
  openingQuantity: string;
  locationId: string;
  areaId: string;
  lotCode: string;
  dateType: string;
  expiryDate: string;
  industry: IndustryDraft;
};

export function defaultTaxClassId(data: Pick<ProductFormData, "tax" | "taxClasses">) {
  const wanted = data.tax?.defaultTaxClassId;
  return (wanted && data.taxClasses.some((item) => item.id === wanted) ? wanted : data.taxClasses[0]?.id) || "";
}

export function requiredIndustryFields(fields: IndustryFieldDefinition[]) {
  return fields.filter((field) => field.isRequired && (field.appliesTo === "product" || field.appliesTo === "variant"));
}

export function emptyQuickAdd(data: ProductFormData, keep?: QuickAddForm): QuickAddForm {
  return {
    name: "",
    categoryId: keep?.categoryId || "",
    brandId: keep && keep.brandId !== NEW_BRAND ? keep.brandId : "",
    newBrandName: "",
    sku: "",
    barcode: "",
    plu: "",
    sellPriceIncTax: "",
    taxClassId: keep?.taxClassId || defaultTaxClassId(data),
    costExTax: "",
    sameOnlinePrice: true,
    onlinePriceIncTax: "",
    memberPriceIncTax: "",
    memberGroupId: keep?.memberGroupId || data.customerGroups[0]?.id || "",
    sellingUnitId: keep?.sellingUnitId || defaultUnitId(data.units),
    netContent: "",
    netContentUnitId: keep?.netContentUnitId || "",
    openingQuantity: "",
    locationId: keep?.locationId || primaryLocationId(data.stockLocations),
    areaId: keep?.areaId || "",
    lotCode: "",
    dateType: keep?.dateType || data.options.batchDateTypes[0]?.value || "",
    expiryDate: "",
    industry: {},
  };
}

function quickMoney(value: string, name: string, errors: Record<string, string>, key: string) {
  const text = value.trim();
  if (!text) {
    return null;
  }
  const amount = Number(text);
  if (Number.isNaN(amount) || amount < 0) {
    errors[key] = `${name} cannot be negative.`;
    return null;
  }
  return Math.round(amount * 100) / 100;
}

export function buildQuickAdd(form: QuickAddForm, fields: IndustryFieldDefinition[] = []) {
  const errors: Record<string, string> = {};
  const name = form.name.trim();
  if (!name) {
    errors.name = "Product name is required.";
  }
  limit(form.name, 200, "Product name is too long.", errors, "name");
  if (!form.categoryId) {
    errors.categoryId = "Select a category.";
  }
  if (form.brandId === NEW_BRAND && !form.newBrandName.trim()) {
    errors.newBrandName = "Enter the new brand name.";
  }
  limit(form.newBrandName, 100, "The brand name is too long.", errors, "newBrandName");
  limit(form.sku, 100, "SKU is too long.", errors, "sku");
  limit(form.barcode, 100, "A barcode is too long.", errors, "barcode");
  const plu = form.plu.trim();
  if (plu && !/^\d{4,6}$/.test(plu)) {
    errors.plu = "A PLU is four or five digits.";
  }
  const price = quickMoney(form.sellPriceIncTax, "Price", errors, "sellPriceIncTax");
  if (!errors.sellPriceIncTax && !(price && price > 0)) {
    errors.sellPriceIncTax = "Enter a selling price more than $0.00.";
  }
  if (!form.taxClassId) {
    errors.taxClassId = "Select a tax class.";
  }
  const costText = form.costExTax.trim();
  const cost = costText ? Number(costText) : null;
  if (cost != null && (Number.isNaN(cost) || cost < 0)) {
    errors.costExTax = "Unit cost cannot be negative.";
  }
  const online = form.sameOnlinePrice ? null : quickMoney(form.onlinePriceIncTax, "Online price", errors, "onlinePriceIncTax");
  if (!form.sameOnlinePrice && online == null && !errors.onlinePriceIncTax) {
    errors.onlinePriceIncTax = "Enter the online price, or tick Use the till price online.";
  }
  const member = quickMoney(form.memberPriceIncTax, "Member price", errors, "memberPriceIncTax");
  if (member != null && !form.memberGroupId) {
    errors.memberGroupId = "Choose the customer group that gets the member price.";
  }
  const netContent = optionalQuantity(form.netContent, "Net content", errors, "netContent");
  if (netContent != null && !form.netContentUnitId) {
    errors.netContentUnitId = "Choose the unit of the net content.";
  }
  const quantity = optionalQuantity(form.openingQuantity, "Opening stock", errors, "openingQuantity");
  const opening = quantity != null && quantity > 0;
  const lotCode = form.lotCode.trim();
  if (opening && !form.locationId) {
    errors.locationId = "Choose the store that holds the opening stock.";
  }
  if (!opening && (lotCode || form.expiryDate)) {
    errors.openingQuantity = "Enter the opening stock for this batch.";
  }
  if (form.expiryDate && !lotCode) {
    errors.lotCode = "Enter the batch or lot number for this expiry date.";
  }
  limit(form.lotCode, 60, "The batch or lot number is too long.", errors, "lotCode");
  const required = requiredIndustryFields(fields);
  const industryData = buildIndustryData(form.industry, required, "product", errors, "industry");
  const variantIndustryData = buildIndustryData(form.industry, required, "variant", errors, "industry");

  const request: ProductQuickAddSave = {
    name,
    categoryId: form.categoryId,
    brandId: form.brandId && form.brandId !== NEW_BRAND ? form.brandId : null,
    newBrandName: form.brandId === NEW_BRAND ? form.newBrandName.trim() : null,
    sku: form.sku.trim() || null,
    barcode: form.barcode.trim() || null,
    plu: plu || null,
    sellPriceIncTax: price ?? 0,
    taxClassId: form.taxClassId,
    costExTax: cost != null && !Number.isNaN(cost) ? Math.round(cost * 10000) / 10000 : null,
    onlinePriceIncTax: online,
    memberPriceIncTax: member,
    memberGroupId: member != null ? form.memberGroupId || null : null,
    sellingUnitId: form.sellingUnitId || null,
    netContent,
    netContentUnitId: netContent != null ? form.netContentUnitId || null : null,
    openingQuantity: opening ? quantity : null,
    locationId: opening ? form.locationId : null,
    areaId: opening ? form.areaId || null : null,
    lotCode: opening ? lotCode || null : null,
    dateType: opening && lotCode ? form.dateType || null : null,
    expiryDate: opening && lotCode && form.expiryDate ? form.expiryDate : null,
    industryData: Object.keys(industryData).length > 0 ? industryData : null,
    variantIndustryData: Object.keys(variantIndustryData).length > 0 ? variantIndustryData : null,
  };
  return { request, errors };
}

export function quickMargin(form: QuickAddForm, data: ProductFormData) {
  const tax = data.taxClasses.find((item) => item.id === form.taxClassId);
  const priceEx = priceExcludingTax(form.sellPriceIncTax, tax?.rate ?? 0);
  const cost = Number(form.costExTax);
  if (priceEx == null || priceEx <= 0 || !form.costExTax.trim() || Number.isNaN(cost)) {
    return null;
  }
  return { priceEx, percent: ((priceEx - cost) / priceEx) * 100 };
}

function quickBarcodeType(code: string, data: ProductFormData) {
  const digits = /^\d+$/.test(code);
  const wanted = !digits ? "custom" : code.length === 8 || code.length === 13 ? "ean" : code.length === 12 ? "upc" : code.length === 14 ? "itf" : "custom";
  return data.barcodeTypes.find((item) => item.code === wanted)?.id || data.barcodeTypes[0]?.id || "";
}

export function quickAddToFull(form: QuickAddForm, data: ProductFormData, extras?: QuickAddExtras | null): { product: ProductForm; sku: SkuForm } {
  const selling = unitById(data.units, form.sellingUnitId);
  const onlineChannel = data.channels.find((item) => item.code === "online");
  const barcode = form.barcode.trim();
  const prices: PriceDraft[] = [];
  const blankPrice = { startsOn: "", endsOn: "", minimumQuantity: "", maximumQuantity: "", quantityMultiple: "" };
  if (!form.sameOnlinePrice && form.onlinePriceIncTax.trim() && onlineChannel) {
    prices.push({ key: lineKey(), customerGroupId: "", channelId: onlineChannel.id, priceIncTax: form.onlinePriceIncTax.trim(), ...blankPrice });
  }
  if (form.memberPriceIncTax.trim() && form.memberGroupId) {
    prices.push({ key: lineKey(), customerGroupId: form.memberGroupId, channelId: "", priceIncTax: form.memberPriceIncTax.trim(), ...blankPrice });
  }
  return {
    product: {
      ...emptyProduct(),
      name: form.name.trim(),
      categoryId: form.categoryId,
      brandId: form.brandId === NEW_BRAND ? "" : form.brandId,
      itemType: selling?.kind === WEIGHT ? "weighted" : "standard",
      ...(extras ? { description: extras.description, searchTerms: extras.searchTerms, tags: extras.tags, industry: extras.productIndustry } : {}),
    },
    sku: {
      ...emptySku(),
      ...(extras ? { industry: extras.variantIndustry } : {}),
      sku: form.sku.trim(),
      shortDescription: extras?.shortDescription || form.name.trim(),
      sellPriceIncTax: form.sellPriceIncTax.trim(),
      averageCostExTax: form.costExTax.trim() || "0",
      taxClassId: form.taxClassId,
      plu: form.plu.trim(),
      sellingUnitId: form.sellingUnitId,
      netContent: form.netContent.trim(),
      netContentUnitId: form.netContent.trim() ? form.netContentUnitId : "",
      barcodes: barcode ? [{ key: lineKey(), code: barcode, barcodeTypeId: quickBarcodeType(barcode, data), isPrimary: true, isEnabled: true, unitName: "" }] : [],
      prices,
    },
  };
}


export function quickAddField(message: string) {
  const text = message.toLowerCase();
  const pairs: Array<[string, keyof QuickAddForm]> = [
    ["brand", "newBrandName"],
    ["barcode", "barcode"],
    ["plu", "plu"],
    ["sku", "sku"],
    ["category", "categoryId"],
    ["tax class", "taxClassId"],
    ["net content", "netContent"],
    ["selling unit", "sellingUnitId"],
    ["customer group", "memberGroupId"],
    ["batch", "lotCode"],
    ["area", "areaId"],
    ["location", "locationId"],
    ["store", "locationId"],
    ["price", "sellPriceIncTax"],
    ["product name", "name"],
  ];
  return pairs.find(([phrase]) => text.includes(phrase))?.[1] ?? null;
}

export function quickSeed(state: unknown) {
  const seed = (state as { quickAdd?: { product: ProductForm; sku: SkuForm } } | null)?.quickAdd;
  return seed && seed.product && seed.sku ? seed : null;
}

export type QuickAddExtras = {
  shortDescription: string;
  description: string;
  searchTerms: string;
  tags: string[];
  productIndustry: IndustryDraft;
  variantIndustry: IndustryDraft;
};

export type QuickAddAi = {
  form: QuickAddForm;
  extras: QuickAddExtras;
  sources: Record<string, string>;
  needsCheck: string[];
  matchedProductName: string | null;
  aiUsed: boolean;
  message: string | null;
};

export const AI_PROMPT_MAX = 200;

export function aiPromptErrors(prompt: string, barcode: string) {
  const errors: Record<string, string> = {};
  const text = prompt.trim();
  if (!text) {
    errors.prompt = "Type the product name first.";
  } else if (text.length < 3) {
    errors.prompt = "Type at least three letters of the product name.";
  }
  limit(prompt, AI_PROMPT_MAX, "Product name is too long.", errors, "prompt");
  limit(barcode, 100, "A barcode is too long.", errors, "barcode");
  return errors;
}

function knownId(id: string | null, items: Array<{ id: string }>) {
  return id && items.some((item) => item.id === id) ? id : "";
}

export function quickFromSuggestion(prompt: string, barcode: string, suggestion: ProductSuggestion, data: ProductFormData, canAddBrand: boolean): QuickAddAi {
  const base = emptyQuickAdd(data);
  const brandId = knownId(suggestion.brandId, data.brands);
  const newBrand = !brandId && canAddBrand ? (suggestion.newBrandName || "").trim() : "";
  const sellingUnitId = knownId(suggestion.sellingUnitId, data.units) || base.sellingUnitId;
  const weighed = unitById(data.units, sellingUnitId)?.kind === WEIGHT;
  const packUnitId = knownId(suggestion.netContentUnitId, data.units);
  const pack = !weighed && suggestion.netContent != null && suggestion.netContent > 0 && packUnitId;
  const sources = { ...suggestion.sources };
  if (!newBrand) {
    delete sources.newBrandName;
  }
  return {
    form: {
      ...base,
      name: prompt.trim(),
      barcode: barcode.trim(),
      categoryId: knownId(suggestion.categoryId, data.categories),
      brandId: brandId || (newBrand ? NEW_BRAND : ""),
      newBrandName: newBrand,
      taxClassId: knownId(suggestion.taxClassId, data.taxClasses) || base.taxClassId,
      sellingUnitId,
      netContent: pack ? String(suggestion.netContent) : "",
      netContentUnitId: pack ? packUnitId : base.netContentUnitId,
    },
    extras: {
      shortDescription: suggestion.shortDescription || "",
      description: suggestion.description || "",
      searchTerms: suggestion.searchTerms || "",
      tags: suggestion.tags,
      productIndustry: industryDraftFromRecord(suggestion.productIndustryData),
      variantIndustry: industryDraftFromRecord(suggestion.variantIndustryData),
    },
    sources,
    needsCheck: suggestion.needsCheck,
    matchedProductName: suggestion.matchedProductName,
    aiUsed: suggestion.aiUsed,
    message: suggestion.message,
  };
}

const AI_FIELD_KEYS: Partial<Record<keyof QuickAddForm, string[]>> = {
  categoryId: ["categoryId"],
  brandId: ["brandId", "newBrandName"],
  newBrandName: ["newBrandName"],
  taxClassId: ["taxClassId"],
  sellingUnitId: ["sellingUnitId"],
  netContent: ["netContent"],
  netContentUnitId: ["netContentUnitId"],
};

export function quickAiHint(ai: QuickAddAi | null, form: QuickAddForm, key: keyof QuickAddForm) {
  const keys = AI_FIELD_KEYS[key];
  if (!ai || !keys || form[key] !== ai.form[key] || !form[key]) {
    return undefined;
  }
  const source = keys.map((item) => ai.sources[item]).find(Boolean);
  if (!source) {
    return undefined;
  }
  if (keys.some((item) => ai.needsCheck.includes(item))) {
    return "Suggested by AI. Check it before saving.";
  }
  if (source === "catalogue") {
    return ai.matchedProductName ? `Same as ${ai.matchedProductName}.` : "From your catalogue.";
  }
  return "Suggested by AI.";
}

function wordList(words: string[]) {
  return words.length < 2 ? words.join("") : `${words.slice(0, -1).join(", ")} and ${words[words.length - 1]}`;
}

export function quickAiSummary(ai: QuickAddAi) {
  const filled = [
    ai.sources.categoryId ? "category" : "",
    ai.sources.brandId || ai.sources.newBrandName ? "brand" : "",
    ai.sources.taxClassId ? "tax" : "",
    ai.sources.sellingUnitId ? "selling unit" : "",
    ai.form.netContent ? "pack size" : "",
  ].filter(Boolean);
  const industry = Object.keys(ai.extras.productIndustry).length + Object.keys(ai.extras.variantIndustry).length;
  const extras = [
    ai.extras.description ? "a description" : "",
    ai.extras.searchTerms ? "search words" : "",
    ai.extras.tags.length ? (ai.extras.tags.length === 1 ? "1 tag" : `${ai.extras.tags.length} tags`) : "",
    industry ? (industry === 1 ? "1 industry detail" : `${industry} industry details`) : "",
  ].filter(Boolean);
  return {
    filled: filled.length ? `Filled the ${wordList(filled)}. Add the price, check the marked fields, then save.` : "Nothing could be filled for this name. Fill the fields yourself.",
    extras: extras.length ? `Also wrote ${wordList(extras)}. Continue to full product to keep them.` : "",
  };
}
