import { API } from "../helpers/baseURL";

export type NamedItem = {
  id?: string;
  name: string;
  isActive: boolean;
};

export type NamedRecord = NamedItem & {
  id: string;
  sortOrder: number;
};

export type ServiceChargeItem = {
  id?: string;
  name: string;
  percent: number;
  isActive: boolean;
  autoEnable: boolean;
  locationIds: string[];
  channelId: string | null;
};

export type ServiceChargeRecord = {
  id: string;
  name: string;
  percent: number;
  isActive: boolean;
  autoEnable: boolean;
  locations: { id: string; name: string }[];
  channelId: string | null;
  channelName: string | null;
  sortOrder: number;
};

export type OrderTypeItem = {
  id?: string;
  name: string;
  code: string | null;
  isActive: boolean;
  isDefault: boolean;
  channelId: string | null;
  askCustomer: boolean;
};

export type OrderTypeRecord = OrderTypeItem & {
  id: string;
  channelName: string | null;
  sortOrder: number;
};

export type UnitItem = {
  id?: string;
  name: string;
  symbol: string;
  kind: string;
  factor: number | null;
  isActive: boolean;
  isDefault: boolean;
};

export type UnitRecord = UnitItem & {
  id: string;
  kindLabel: string;
  sortOrder: number;
  skuCount: number;
};

export type StockAreaItem = {
  id?: string;
  key: string;
  parentKey: string | null;
  name: string;
  code: string;
  type: string;
  address: string | null;
  isActive: boolean;
};

export type StockAreaRecord = {
  id: string;
  locationId: string;
  parentId: string | null;
  name: string;
  code: string;
  type: string;
  typeLabel: string;
  path: string;
  depth: number;
  address: string | null;
  isActive: boolean;
  sortOrder: number;
};

export function listStockAreas(locationId: string) {
  return API.get<StockAreaRecord[]>(`/settings/stock-area?locationId=${locationId}`).then((response) => response.data);
}

export function saveStockAreas(locationId: string, items: StockAreaItem[]) {
  return API.put<StockAreaRecord[]>("/settings/stock-area", { locationId, items }).then((response) => response.data);
}

export function listReportingGroups() {
  return API.get<NamedRecord[]>("/settings/reporting-group").then((response) => response.data);
}

export function saveReportingGroups(items: NamedItem[]) {
  return API.put<NamedRecord[]>("/settings/reporting-group", { items }).then((response) => response.data);
}

export function listServiceCharges() {
  return API.get<ServiceChargeRecord[]>("/settings/service-charge").then((response) => response.data);
}

export function saveServiceCharges(items: ServiceChargeItem[]) {
  return API.put<ServiceChargeRecord[]>("/settings/service-charge", { items }).then((response) => response.data);
}

export function listRefundReasons() {
  return API.get<NamedRecord[]>("/settings/refund-reason").then((response) => response.data);
}

export function saveRefundReasons(items: NamedItem[]) {
  return API.put<NamedRecord[]>("/settings/refund-reason", { items }).then((response) => response.data);
}

export function listOrderTypes() {
  return API.get<OrderTypeRecord[]>("/settings/order-type").then((response) => response.data);
}

export function saveOrderTypes(items: OrderTypeItem[]) {
  return API.put<OrderTypeRecord[]>("/settings/order-type", { items }).then((response) => response.data);
}

export function listUnits() {
  return API.get<UnitRecord[]>("/settings/unit").then((response) => response.data);
}

export function saveUnits(items: UnitItem[]) {
  return API.put<UnitRecord[]>("/settings/unit", { items }).then((response) => response.data);
}

export type ItemFieldRecord = {
  id: string;
  source: "industry" | "custom";
  key: string;
  label: string;
  dataType: string;
  options: string[];
  appliesTo: string;
  hint: string | null;
  isVisible: boolean;
  isRequired: boolean;
  filledCount: number;
};

export type ItemFieldList = {
  industryName: string | null;
  fields: ItemFieldRecord[];
};

export type ItemFieldSave = {
  id?: string;
  source: "industry" | "custom";
  label: string;
  dataType: string;
  options: string[];
  appliesTo: string;
  hint: string | null;
  isVisible: boolean;
  isRequired: boolean;
};

export function listItemFields() {
  return API.get<ItemFieldList>("/settings/item-field").then((response) => response.data);
}

export function saveItemFields(items: ItemFieldSave[]) {
  return API.put<ItemFieldList>("/settings/item-field", { items }).then((response) => response.data);
}

export type TaxRateRecord = {
  id: string;
  name: string;
  ratePercent: number;
  skuCount: number;
};

export type TaxSettings = {
  taxName: string;
  registered: boolean;
  pricesIncludeTax: boolean;
  defaultTaxClassId: string | null;
  rates: TaxRateRecord[];
};

export type TaxSettingsSave = {
  registered: boolean;
  pricesIncludeTax: boolean;
  rates: { id?: string; name: string; ratePercent: number; isDefault: boolean }[];
};

export function getTaxSettings() {
  return API.get<TaxSettings>("/settings/tax").then((response) => response.data);
}

export function saveTaxSettings(request: TaxSettingsSave) {
  return API.put<TaxSettings>("/settings/tax", request).then((response) => response.data);
}
