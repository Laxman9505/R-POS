import { API } from "../helpers/baseURL";
import { listQuery, type ListFilter, type PagedResult } from "./listApi";

export type DeviceFilter = ListFilter & {
  isActive?: string;
  locationId?: string;
};

export type PrinterListItem = {
  id: string;
  name: string;
  kind: string;
  locationId: string;
  locationName: string;
  printerTypeId: string;
  printerTypeName: string;
  address: string;
  paperWidthId: string;
  paperWidthName: string;
  isActive: boolean;
};

export type PrinterRecord = PrinterListItem & {
  createdAt: string;
  updatedAt: string | null;
};

export type PrinterSave = {
  name: string;
  kind: string;
  locationId: string;
  printerTypeId: string;
  address: string;
  paperWidthId: string;
  isActive: boolean;
};

export type RegisterListItem = {
  id: string;
  name: string;
  code: string | null;
  locationId: string;
  locationName: string;
  printerId: string | null;
  printerName: string | null;
  receiptPrefix: string | null;
  printReceipt: boolean;
  openCashDrawer: boolean;
  cashManagement: boolean;
  promptForStaff: boolean;
  isActive: boolean;
};

export type RegisterRecord = RegisterListItem & {
  createdAt: string;
  updatedAt: string | null;
};

export type RegisterSave = {
  name: string;
  code: string | null;
  locationId: string;
  printerId: string | null;
  receiptPrefix: string | null;
  printReceipt: boolean;
  openCashDrawer: boolean;
  cashManagement: boolean;
  promptForStaff: boolean;
  isActive: boolean;
};

export type PosDeviceListItem = {
  id: string;
  name: string;
  deviceCode: string | null;
  deviceIdentifier: string;
  platform: string;
  registerId: string;
  registerName: string;
  locationId: string;
  locationName: string;
  stockLocation: string | null;
  isActive: boolean;
};

export type PosDeviceRecord = PosDeviceListItem & {
  layoutDirection: string;
  lockScreenMinutes: number | null;
  showProductImage: boolean;
  showPriceOnTiles: boolean;
  newItemsAtTop: boolean;
  loginWithPin: boolean;
  loginWithRfid: boolean;
  createdAt: string;
  updatedAt: string | null;
};

export type PosDeviceSave = {
  name: string;
  deviceCode: string;
  deviceIdentifier: string;
  platform: string;
  layoutDirection: string;
  lockScreenMinutes: number | null;
  showProductImage: boolean;
  showPriceOnTiles: boolean;
  newItemsAtTop: boolean;
  loginWithPin: boolean;
  loginWithRfid: boolean;
  stockLocation: string | null;
  registerId: string;
  isActive: boolean;
};

function query(filter: DeviceFilter) {
  const params = new URLSearchParams(listQuery(filter));
  if (filter.isActive) {
    params.set("isActive", filter.isActive);
  }
  if (filter.locationId) {
    params.set("locationId", filter.locationId);
  }
  return params.toString();
}

export function listPrinters(filter: DeviceFilter) {
  return API.get<PagedResult<PrinterListItem>>(`/device/printer?${query(filter)}`).then((response) => response.data);
}

export function getPrinter(id: string) {
  return API.get<PrinterRecord>(`/device/printer/${id}`).then((response) => response.data);
}

export function createPrinter(request: PrinterSave) {
  return API.post<PrinterRecord>("/device/printer", request).then((response) => response.data);
}

export function updatePrinter(id: string, request: PrinterSave) {
  return API.put<PrinterRecord>(`/device/printer/${id}`, request).then((response) => response.data);
}

export function deletePrinter(id: string) {
  return API.delete(`/device/printer/${id}`).then((response) => response.data);
}

export function listRegisters(filter: DeviceFilter) {
  return API.get<PagedResult<RegisterListItem>>(`/device/register?${query(filter)}`).then((response) => response.data);
}

export function getRegister(id: string) {
  return API.get<RegisterRecord>(`/device/register/${id}`).then((response) => response.data);
}

export function createRegister(request: RegisterSave) {
  return API.post<RegisterRecord>("/device/register", request).then((response) => response.data);
}

export function updateRegister(id: string, request: RegisterSave) {
  return API.put<RegisterRecord>(`/device/register/${id}`, request).then((response) => response.data);
}

export function deleteRegister(id: string) {
  return API.delete(`/device/register/${id}`).then((response) => response.data);
}

export function listPosDevices(filter: DeviceFilter) {
  return API.get<PagedResult<PosDeviceListItem>>(`/device/pos-device?${query(filter)}`).then((response) => response.data);
}

export function getPosDevice(id: string) {
  return API.get<PosDeviceRecord>(`/device/pos-device/${id}`).then((response) => response.data);
}

export function createPosDevice(request: PosDeviceSave) {
  return API.post<PosDeviceRecord>("/device/pos-device", request).then((response) => response.data);
}

export function updatePosDevice(id: string, request: PosDeviceSave) {
  return API.put<PosDeviceRecord>(`/device/pos-device/${id}`, request).then((response) => response.data);
}

export function deletePosDevice(id: string) {
  return API.delete(`/device/pos-device/${id}`).then((response) => response.data);
}

export type ReceiptTemplateListItem = {
  id: string;
  name: string;
  locationId: string | null;
  locationName: string | null;
  style: string;
  logoUrl: string;
  copies: number;
  isActive: boolean;
};

export type ReceiptTemplateRecord = ReceiptTemplateListItem & {
  logoKey: string | null;
  headerText: string | null;
  footerText: string | null;
  websiteUrl: string | null;
  facebookUrl: string | null;
  instagram: string | null;
  showShopDetails: boolean;
  showAbn: boolean;
  showTaxInvoice: boolean;
  taxInvoiceLabel: string;
  showServedBy: boolean;
  servedByLabel: string;
  showTaxPerLine: boolean;
  showTaxTotal: boolean;
  discountDisplay: string;
  showDiscountPercent: boolean;
  showProductAttributes: boolean;
  hideZeroAmount: boolean;
  hideZeroQuantity: boolean;
  showBarcode: boolean;
  showLoyalty: boolean;
  showGiftCard: boolean;
  showPaymentHistory: boolean;
  bankAccountName: string | null;
  bankBsb: string | null;
  bankAccountNumber: string | null;
  createdAt: string;
  updatedAt: string | null;
};

export type ReceiptTemplateSave = {
  name: string;
  locationId: string | null;
  style: string;
  headerText: string | null;
  footerText: string | null;
  websiteUrl: string | null;
  facebookUrl: string | null;
  instagram: string | null;
  showShopDetails: boolean;
  showAbn: boolean;
  showTaxInvoice: boolean;
  taxInvoiceLabel: string;
  showServedBy: boolean;
  servedByLabel: string;
  showTaxPerLine: boolean;
  showTaxTotal: boolean;
  discountDisplay: string;
  showDiscountPercent: boolean;
  showProductAttributes: boolean;
  hideZeroAmount: boolean;
  hideZeroQuantity: boolean;
  showBarcode: boolean;
  showLoyalty: boolean;
  showGiftCard: boolean;
  showPaymentHistory: boolean;
  bankAccountName: string | null;
  bankBsb: string | null;
  bankAccountNumber: string | null;
  copies: number;
  isActive: boolean;
  imageBase64: string | null;
  fileName: string | null;
  isImageDeleted: boolean;
};

export function listReceiptTemplates(filter: DeviceFilter) {
  return API.get<PagedResult<ReceiptTemplateListItem>>(`/receipt-template?${query(filter)}`).then((response) => response.data);
}

export function getReceiptTemplate(id: string) {
  return API.get<ReceiptTemplateRecord>(`/receipt-template/${id}`).then((response) => response.data);
}

export function createReceiptTemplate(request: ReceiptTemplateSave) {
  return API.post<ReceiptTemplateRecord>("/receipt-template", request).then((response) => response.data);
}

export function updateReceiptTemplate(id: string, request: ReceiptTemplateSave) {
  return API.put<ReceiptTemplateRecord>(`/receipt-template/${id}`, request).then((response) => response.data);
}

export function deleteReceiptTemplate(id: string) {
  return API.delete(`/receipt-template/${id}`).then((response) => response.data);
}
