import { API } from "../helpers/baseURL";
import type { GiftCardDesign, GiftCardSettings } from "./giftCardApi";
import type { DocumentBusiness } from "./listApi";
import type { LoyaltySettings, LoyaltyTier } from "./loyaltyApi";
import type { PurchasingSettings } from "./purchasingApi";
import type { StocktakeSettings } from "./stocktakeApi";
import { readWorkingLocation } from "../helpers/workingLocation";

export type IndustryOption = {
  id: string;
  name: string;
};

export type CountryOption = {
  id: string;
  name: string;
  code: string;
  currencyCode: string;
  businessNumberLabel: string;
  businessNumberDigits: number | null;
};

export type LocationCountOption = {
  id: string;
  name: string;
};

export type RegistrationFormData = {
  industries: IndustryOption[];
  countries: CountryOption[];
  locationCounts: LocationCountOption[];
};

export function getRegistrationFormData() {
  return API.get<RegistrationFormData>("/form-data/registration").then((response) => response.data);
}

export type CategoryOption = {
  id: string;
  name: string;
  parentCategoryId: string | null;
  parentName: string | null;
};

export type CategoryFormData = {
  parentCategories: CategoryOption[];
};

export type SupplierCountryOption = {
  id: string;
  name: string;
};

export type SupplierFormData = {
  countries: SupplierCountryOption[];
  paymentTerms: ValueOption[];
  freightTerms: ValueOption[];
  orderingMethods: ValueOption[];
  deliveryDays: ValueOption[];
};

export function getCategoryFormData() {
  return API.get<CategoryFormData>("/form-data/category").then((response) => response.data);
}

export function getSupplierFormData() {
  return API.get<SupplierFormData>("/form-data/supplier").then((response) => response.data);
}

export type NamedOption = {
  id: string;
  name: string;
};

export type LocationOption = NamedOption & {
  isPrimary: boolean;
};

export type LocationGroupOption = NamedOption & {
  kind: string;
  locationIds: string[];
};

export function primaryLocationId(locations: readonly { id: string; isPrimary?: boolean }[]) {
  const working = readWorkingLocation();
  return locations.find((item) => item.id === working)?.id || locations.find((item) => item.isPrimary)?.id || locations[0]?.id || "";
}

export function businessPrimaryLocationId(locations: readonly { id: string; isPrimary?: boolean }[]) {
  return locations.find((item) => item.isPrimary)?.id || locations[0]?.id || "";
}

export type CodeOption = {
  id: string;
  name: string;
  code: string;
};

export type TaxClassOption = {
  id: string;
  name: string;
  rate: number;
  pricesIncludeTax: boolean;
};

export type SupplierPick = {
  id: string;
  name: string;
  code: string;
};

export type AttributeValueOption = {
  id: string;
  value: string;
  listOrder: number;
};

export type AttributeOption = {
  id: string;
  name: string;
  createsVariants: boolean;
  sortOrder: number;
  values: AttributeValueOption[];
};

export type ValueOption = {
  value: string;
  label: string;
};

export type IndustryReference = {
  id: string;
  code: string;
  name: string;
  capabilities: string[];
};

export type IndustryFieldType = "text" | "textarea" | "number" | "select" | "multiselect" | "check" | "date";
export type IndustryFieldLevel = "product" | "variant" | "serial";

export type IndustryFieldDefinition = {
  id: string;
  industryId: string;
  industryCode: string;
  key: string;
  label: string;
  dataType: IndustryFieldType;
  options: string[];
  appliesTo: IndustryFieldLevel;
  isRequired: boolean;
  isSearchable: boolean;
  hint: string | null;
  sortOrder: number;
  source: "industry" | "custom";
  isVisible: boolean;
};

export type ProductTaxSettings = {
  name: string;
  registered: boolean;
  pricesIncludeTax: boolean;
  defaultTaxClassId: string | null;
};

export type ProductEditorTab = {
  code: string;
  label: string;
  level: string;
  capability: string | null;
  sections: string[];
};

export type UnitOption = {
  id: string;
  name: string;
  symbol: string;
  kind: string;
  factor: number | null;
  isActive: boolean;
  isDefault: boolean;
};

export type UnitPriceBasisOption = {
  value: string;
  label: string;
  kind: string;
  amount: number;
};

export type ProductOptionSets = {
  statuses: ValueOption[];
  itemTypes: ValueOption[];
  rangeModes: ValueOption[];
  markdownPolicies: ValueOption[];
  returnPolicies: ValueOption[];
  onlineStockRules: ValueOption[];
  oversellRules: ValueOption[];
  ownerships: ValueOption[];
  changeApprovals: ValueOption[];
  minimumAges: number[];
  unitPriceBases: UnitPriceBasisOption[];
  batchDateTypes: ValueOption[];
  serialStatuses: ValueOption[];
  stockFilters: ValueOption[];
  missingDetails: ValueOption[];
  originStatements: ValueOption[];
  dietaryFlags: ValueOption[];
  storageConditions: ValueOption[];
  scaleLabelBarcodes: ValueOption[];
  scaleLabelSizes: ValueOption[];
  dangerousGoodsClasses: ValueOption[];
  poisonSchedules: ValueOption[];
  capabilities: ValueOption[];
};

export type ProductFormData = {
  categories: CategoryOption[];
  brands: NamedOption[];
  tags: NamedOption[];
  taxClasses: TaxClassOption[];
  tax: ProductTaxSettings;
  weightUnits: CodeOption[];
  dimensionUnits: CodeOption[];
  units: UnitOption[];
  barcodeTypes: CodeOption[];
  channels: CodeOption[];
  suppliers: SupplierPick[];
  locations: LocationOption[];
  stockLocations: LocationOption[];
  locationGroups: LocationGroupOption[];
  areas: StockAreaOption[];
  discountRules: NamedOption[];
  customerGroups: NamedOption[];
  attributes: AttributeOption[];
  countries: NamedOption[];
  industry: IndustryReference | null;
  industries: IndustryReference[];
  industryFields: IndustryFieldDefinition[];
  tabs: ProductEditorTab[];
  options: ProductOptionSets;
  aiAvailable: boolean;
};

export function emptyProductFormData(): ProductFormData {
  return {
    categories: [],
    brands: [],
    tags: [],
    taxClasses: [],
    tax: { name: "GST", registered: true, pricesIncludeTax: true, defaultTaxClassId: null },
    weightUnits: [],
    dimensionUnits: [],
    units: [],
    barcodeTypes: [],
    channels: [],
    suppliers: [],
    locations: [],
    stockLocations: [],
    locationGroups: [],
    areas: [],
    discountRules: [],
    customerGroups: [],
    attributes: [],
    countries: [],
    industry: null,
    industries: [],
    industryFields: [],
    tabs: [],
    options: {
      statuses: [],
      itemTypes: [],
      rangeModes: [],
      markdownPolicies: [],
      returnPolicies: [],
      onlineStockRules: [],
      oversellRules: [],
      ownerships: [],
      changeApprovals: [],
      minimumAges: [],
      unitPriceBases: [],
      batchDateTypes: [],
      serialStatuses: [],
      stockFilters: [],
      missingDetails: [],
      originStatements: [],
      dietaryFlags: [],
      storageConditions: [],
      scaleLabelBarcodes: [],
      scaleLabelSizes: [],
      dangerousGoodsClasses: [],
      poisonSchedules: [],
      capabilities: [],
    },
    aiAvailable: false,
  };
}

export function getProductFormData() {
  return API.get<ProductFormData>("/form-data/product").then((response) => response.data);
}

export type CustomerGroupOption = {
  id: string;
  name: string;
  code: string | null;
  discountPercent: number | null;
  isDefault: boolean;
};

export type CustomerFormData = {
  groups: CustomerGroupOption[];
  locations: LocationOption[];
  countries: NamedOption[];
};

export function getCustomerFormData() {
  return API.get<CustomerFormData>("/form-data/customer").then((response) => response.data);
}

export type BusinessFormData = {
  countries: CountryOption[];
  industries: IndustryOption[];
  locationCounts: LocationCountOption[];
};

export type LocationFormData = {
  countries: CountryOption[];
  timeZones: NamedOption[];
  headOfficeName: string;
  companies: CompanyOption[];
  ownerships: ValueOption[];
  locationTypes: ValueOption[];
};

export type SettingsFormData = {
  channels: NamedOption[];
  locations: LocationOption[];
  stockLocations: LocationOption[];
  areaTypes: ValueOption[];
  sectionTypes: ValueOption[];
  unitKinds: UnitKindOption[];
  itemFieldTypes: ValueOption[];
  itemFieldLevels: ValueOption[];
};

export type UnitKindOption = {
  value: string;
  label: string;
  base: string | null;
};

export type CompanyOption = {
  id: string;
  legalName: string;
  tradingName: string | null;
  kind: "trading" | "franchisee";
  isActive: boolean;
};

export type ComplianceItemOption = {
  code: string;
  label: string;
  expires: boolean;
  optional: boolean;
};

export function getBusinessFormData() {
  return API.get<BusinessFormData>("/form-data/business").then((response) => response.data);
}

export function getLocationFormData() {
  return API.get<LocationFormData>("/form-data/location").then((response) => response.data);
}

export function getSettingsFormData() {
  return API.get<SettingsFormData>("/form-data/settings").then((response) => response.data);
}

export type PermissionOption = {
  id: string;
  area: string;
  groupName: string;
  code: string;
  name: string;
  sortOrder: number;
};

export type RoleFormData = {
  permissions: PermissionOption[];
};

export type StaffFormData = {
  roles: NamedOption[];
  locations: LocationOption[];
};

export function getRoleFormData() {
  return API.get<RoleFormData>("/form-data/role").then((response) => response.data);
}

export function getStaffFormData() {
  return API.get<StaffFormData>("/form-data/staff").then((response) => response.data);
}

export type DevicePrinterOption = {
  id: string;
  name: string;
  locationId: string;
  kind: string;
};

export type DeviceRegisterOption = {
  id: string;
  name: string;
  locationId: string;
};

export type DeviceFormData = {
  printerTypes: NamedOption[];
  paperWidths: NamedOption[];
  locations: LocationOption[];
  printers: DevicePrinterOption[];
  registers: DeviceRegisterOption[];
};

export function getDeviceFormData() {
  return API.get<DeviceFormData>("/form-data/device").then((response) => response.data);
}

export type HeadOfficeFormData = {
  locations: LocationOption[];
  locationGroups: LocationGroupOption[];
  groupKinds: ValueOption[];
  categories: CategoryOption[];
  franchiseeStatuses: ValueOption[];
  supplyModels: ValueOption[];
  complianceItems: ComplianceItemOption[];
};

export function emptyHeadOfficeFormData(): HeadOfficeFormData {
  return { locations: [], locationGroups: [], groupKinds: [], categories: [], franchiseeStatuses: [], supplyModels: [], complianceItems: [] };
}

export function getHeadOfficeFormData() {
  return API.get<HeadOfficeFormData>("/form-data/head-office").then((response) => response.data);
}

export type DistributionLocationOption = NamedOption & {
  ownerKind: "head_office" | "trading" | "franchise";
  companyName: string | null;
};

export type DistributionGroupOption = NamedOption & {
  kindLabel: string;
  locationCount: number;
};

export type DistributionFormData = {
  locations: DistributionLocationOption[];
  locationGroups: DistributionGroupOption[];
  dataTypes: ValueOption[];
  ownerKinds: ValueOption[];
  modes: ValueOption[];
  audiences: ValueOption[];
  states: ValueOption[];
  triggers: ValueOption[];
};

export function getDistributionFormData() {
  return API.get<DistributionFormData>("/form-data/distribution").then((response) => response.data);
}

export type StockAreaOption = {
  id: string;
  locationId: string;
  path: string;
  depth: number;
  isActive: boolean;
};

export type StockAdjustmentFormData = {
  locations: LocationOption[];
  types: ValueOption[];
  statuses: ValueOption[];
  addReasons: ValueOption[];
  removeReasons: ValueOption[];
  statusReasons: ValueOption[];
  batchReasons: ValueOption[];
  areaReasons: ValueOption[];
  areas: StockAreaOption[];
  batchDateTypes: ValueOption[];
  documentTypes: ValueOption[];
};

export function getStockAdjustmentFormData() {
  return API.get<StockAdjustmentFormData>("/form-data/stock-adjustment").then((response) => response.data);
}

export type PurchasingSupplierOption = NamedOption & {
  code: string;
  paymentTerms: string | null;
  purchaseOrderEmail: string | null;
  email: string | null;
  minimumOrderValue: number | null;
  leadTimeDays: number | null;
};

export type PurchasingLocationOption = NamedOption & {
  isPrimary: boolean;
  companyId: string | null;
  address: string;
  headOfficeSupplyOnly: boolean;
};

export type PurchasingFormData = {
  areas: StockAreaOption[];
  currencyCode: string;
  business: DocumentBusiness;
  suppliers: PurchasingSupplierOption[];
  locations: PurchasingLocationOption[];
  companies: NamedOption[];
  settings: PurchasingSettings;
  canApprove: boolean;
  canChangeSettings: boolean;
  orderStatuses: ValueOption[];
  orderTypes: ValueOption[];
  deliveryMethods: ValueOption[];
  paymentTerms: ValueOption[];
  taxModes: ValueOption[];
  receiptStatuses: ValueOption[];
  creditStatuses: ValueOption[];
  creditReasons: ValueOption[];
  creditResolutions: ValueOption[];
  returnFreight: ValueOption[];
  inventoryTreatments: ValueOption[];
  dispositions: ValueOption[];
  stockStatuses: ValueOption[];
  batchDateTypes: ValueOption[];
  invoiceStatuses: ValueOption[];
  paymentStatuses: ValueOption[];
  chargeTypes: ValueOption[];
  allocations: ValueOption[];
  paymentMethods: ValueOption[];
};

export type StockTransferLocationOption = NamedOption & {
  isPrimary: boolean;
  type: string;
  ownership: string;
  companyId: string | null;
  ownerName: string;
};

export type StockTransferFormData = {
  areas: StockAreaOption[];
  business: DocumentBusiness;
  locations: StockTransferLocationOption[];
  destinations: StockTransferLocationOption[];
  statuses: ValueOption[];
  deliveryMethods: ValueOption[];
  batchDateTypes: ValueOption[];
};

export type StocktakeFormData = {
  areas: StockAreaOption[];
  areaScopes: ValueOption[];
  business: DocumentBusiness;
  locations: StockTransferLocationOption[];
  categories: NamedOption[];
  brands: NamedOption[];
  staff: { userId: string; name: string }[];
  statuses: ValueOption[];
  kinds: ValueOption[];
  frequencies: ValueOption[];
  transferPolicies: ValueOption[];
  reasons: ValueOption[];
  settings: StocktakeSettings;
  canApprove: boolean;
  canChangeSettings: boolean;
};

export type ReplenishmentFormData = {
  locations: StockTransferLocationOption[];
  suppliers: (NamedOption & { code: string })[];
  categories: NamedOption[];
  brands: NamedOption[];
  methods: ValueOption[];
  canOrder: boolean;
  canEditLevels: boolean;
};

export function getReplenishmentFormData() {
  return API.get<ReplenishmentFormData>("/form-data/replenishment").then((response) => response.data);
}

export function getStocktakeFormData() {
  return API.get<StocktakeFormData>("/form-data/stocktake").then((response) => response.data);
}

export function getStockTransferFormData() {
  return API.get<StockTransferFormData>("/form-data/stock-transfer").then((response) => response.data);
}

export function getPurchasingFormData() {
  return API.get<PurchasingFormData>("/form-data/purchasing").then((response) => response.data);
}

export type RecallFormData = {
  areas: StockAreaOption[];
  locations: LocationOption[];
  locationGroups: LocationGroupOption[];
  suppliers: (NamedOption & { code: string })[];
  statuses: ValueOption[];
  reasons: ValueOption[];
  levels: ValueOption[];
  scopes: ValueOption[];
  customerResolutions: ValueOption[];
  owners: ValueOption[];
  supplierRecoveries: ValueOption[];
  stockActions: ValueOption[];
  batchDateTypes: ValueOption[];
};

export function getRecallFormData() {
  return API.get<RecallFormData>("/form-data/recall").then((response) => response.data);
}

export type PromotionTypeOption = {
  value: string;
  label: string;
  title: string;
  description: string;
  class: "product" | "order";
};

export type PromotionFormData = {
  types: PromotionTypeOption[];
  statuses: ValueOption[];
  methods: ValueOption[];
  rewardKinds: ValueOption[];
  requirements: ValueOption[];
  audiences: ValueOption[];
  locationScopes: ValueOption[];
  participations: ValueOption[];
  fundings: ValueOption[];
  weekdays: ValueOption[];
  channels: NamedOption[];
  locations: { id: string; name: string; ownership: string }[];
  locationGroups: NamedOption[];
  customerGroups: NamedOption[];
  categories: CategoryOption[];
  brands: NamedOption[];
  canManage: boolean;
};

export function getPromotionFormData() {
  return API.get<PromotionFormData>("/form-data/promotion").then((response) => response.data);
}

export type LabelTemplateOption = {
  value: string;
  label: string;
  capability: string;
  defaultSize: string;
  fields: string[];
};

export type LabelSizeOption = {
  value: string;
  label: string;
  widthMm: number;
  heightMm: number;
  columns: number;
  rows: number;
};

export type LabelFormData = {
  templates: LabelTemplateOption[];
  sizes: LabelSizeOption[];
  formats: ValueOption[];
  fields: ValueOption[];
  embeds: ValueOption[];
  locations: LocationOption[];
  printers: { id: string; name: string; locationId: string }[];
  customerGroups: NamedOption[];
};

export function getLabelFormData() {
  return API.get<LabelFormData>("/form-data/label").then((response) => response.data);
}

export type GiftCardThemeOption = { value: string; label: string; colour: string; ink: string };

export type GiftCardFormData = {
  business: DocumentBusiness;
  designs: GiftCardDesign[];
  locations: LocationOption[];
  kinds: ValueOption[];
  statuses: ValueOption[];
  paidVias: ValueOption[];
  designGroups: ValueOption[];
  themes: GiftCardThemeOption[];
  settings: GiftCardSettings;
  canManage: boolean;
  canManageSetup: boolean;
  canAdjust: boolean;
  canApprove: boolean;
};

export function getGiftCardFormData() {
  return API.get<GiftCardFormData>("/form-data/gift-card").then((response) => response.data);
}

export type LoyaltyTypeOption = { value: string; label: string; summary: string; example: string };

export type LoyaltyFormData = {
  business: DocumentBusiness;
  types: LoyaltyTypeOption[];
  statuses: ValueOption[];
  channels: ValueOption[];
  roundings: ValueOption[];
  adjustmentApprovals: ValueOption[];
  storeCreditReasons: ValueOption[];
  storeCreditStatuses: ValueOption[];
  storeCreditExpiries: ValueOption[];
  tiers: LoyaltyTier[];
  locations: LocationOption[];
  categories: CategoryOption[];
  settings: LoyaltySettings;
  canManage: boolean;
  canManageProgram: boolean;
  canAdjust: boolean;
  canApprove: boolean;
  canViewCredit: boolean;
  canIssueCredit: boolean;
};

export function getLoyaltyFormData() {
  return API.get<LoyaltyFormData>("/form-data/loyalty").then((response) => response.data);
}

export type PriceChangeFormData = {
  statuses: ValueOption[];
  directions: ValueOption[];
  methods: ValueOption[];
  roundings: ValueOption[];
  reasons: ValueOption[];
  categories: CategoryOption[];
  brands: NamedOption[];
  suppliers: { id: string; name: string; code: string }[];
  canManage: boolean;
};

export function getPriceChangeFormData() {
  return API.get<PriceChangeFormData>("/form-data/price-change").then((response) => response.data);
}

